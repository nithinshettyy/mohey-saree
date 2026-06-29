import express from "express";
import admin, { db } from "../config/firebase.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { verifyAdmin } from "../middleware/adminMiddleware.js";
import { orderLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

// Helper to calculate pricing and validate checkout items
const validateAndCalculateOrder = async (items, couponCode) => {
  let subtotal = 0;
  const validatedItems = [];

  for (const item of items) {
    const prodRef = db.collection("products").doc(item.productId);
    const prodDoc = await prodRef.get();
    if (!prodDoc.exists) {
      throw new Error(`Product ${item.name} not found.`);
    }

    const data = prodDoc.data();
    const stockKey = `${item.color}_${item.size}`;
    const availableStock = data.stock[stockKey] || 0;

    if (availableStock < item.quantity) {
      throw new Error(`Insufficient stock for ${item.name} (${item.color} - ${item.size}).`);
    }

    subtotal += data.price * item.quantity;
    validatedItems.push({
      productId: item.productId,
      name: data.name,
      color: item.color,
      size: item.size,
      quantity: item.quantity,
      price: data.price,
      image: data.images[0] || ""
    });
  }

  // Handle Coupon discount
  let discountAmount = 0;
  if (couponCode) {
    const couponRef = db.collection("coupons").doc(couponCode.toUpperCase());
    const couponDoc = await couponRef.get();
    if (couponDoc.exists) {
      const cData = couponDoc.data();
      if (cData.isActive && new Date(cData.expiryDate) >= new Date() && subtotal >= cData.minOrderValue) {
        if (cData.type === "percentage") {
          discountAmount = (subtotal * cData.value) / 100;
        } else if (cData.type === "flat") {
          discountAmount = Math.min(cData.value, subtotal);
        }
      }
    }
  }

  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const gstAmount = taxableAmount * 0.05; // 5% Saree GST
  const deliveryCharges = subtotal >= 2500 ? 0 : 150;
  const totalAmount = taxableAmount + gstAmount + deliveryCharges;

  return {
    subtotal,
    discountAmount,
    gstAmount,
    deliveryCharges,
    totalAmount,
    validatedItems
  };
};

// Create Order (Checkout)
router.post("/checkout", verifyToken, orderLimiter, async (req, res) => {
  const { items, shippingAddress, couponApplied, paymentMethod } = req.body;

  if (!items || items.length === 0 || !shippingAddress) {
    return res.status(400).json({ message: "Invalid order parameters." });
  }

  try {
    if (!db) {
      return res.status(500).json({ message: "Database offline." });
    }

    // Run order calculation and inventory verification
    const {
      subtotal,
      discountAmount,
      gstAmount,
      deliveryCharges,
      totalAmount,
      validatedItems
    } = await validateAndCalculateOrder(items, couponApplied);

    const orderId = "MHY-" + Math.floor(100000 + Math.random() * 900000);
    const orderData = {
      id: orderId,
      customerId: req.user.uid,
      customerName: req.user.name || shippingAddress.name,
      customerEmail: req.user.email,
      customerPhone: shippingAddress.phone || req.user.phone || "",
      items: validatedItems,
      shippingAddress,
      couponApplied: couponApplied || null,
      discountAmount,
      deliveryCharges,
      gstAmount,
      totalAmount,
      paymentMethod,
      paymentStatus: paymentMethod === "COD" ? "Pending" : "Paid", // stub payments are considered paid
      orderStatus: "Pending",
      statusTimeline: [
        {
          status: "Pending",
          timestamp: new Date(),
          note: "Order placed. Awaiting merchant confirmation."
        }
      ],
      createdAt: new Date()
    };

    // Execute atomic transaction to verify/decrement stock
    await db.runTransaction(async (transaction) => {
      for (const item of validatedItems) {
        const prodRef = db.collection("products").doc(item.productId);
        const prodDoc = await transaction.get(prodRef);
        const prodData = prodDoc.data();

        const stockKey = `${item.color}_${item.size}`;
        const currentStock = prodData.stock[stockKey] || 0;

        if (currentStock < item.quantity) {
          throw new Error(`Insufficient stock for ${item.name} (${stockKey})`);
        }

        const newStockMap = { ...prodData.stock };
        newStockMap[stockKey] = currentStock - item.quantity;
        const newTotalStock = prodData.totalStock - item.quantity;
        const newSoldCount = (prodData.soldCount || 0) + item.quantity;

        transaction.update(prodRef, {
          stock: newStockMap,
          totalStock: newTotalStock,
          soldCount: newSoldCount
        });

        // Log low stock alert if needed
        if (newTotalStock < 5) {
          const alertRef = db.collection("notifications").doc();
          transaction.set(alertRef, {
            userId: "admin",
            title: "Low Stock Alert",
            message: `Product ${prodData.name} has low stock (${newTotalStock} units left).`,
            type: "Stock",
            isRead: false,
            createdAt: new Date()
          });
        }
      }

      // Add order
      const orderRef = db.collection("orders").doc(orderId);
      transaction.set(orderRef, orderData);

      // Increment coupon usage count
      if (couponApplied) {
        const couponRef = db.collection("coupons").doc(couponApplied.toUpperCase());
        transaction.update(couponRef, {
          usageCount: admin.firestore.FieldValue.increment(1)
        });
      }
    });

    // Customer Notification
    await db.collection("notifications").add({
      userId: req.user.uid,
      title: "Order Placed",
      message: `Your order ${orderId} has been successfully placed!`,
      type: "Order",
      isRead: false,
      createdAt: new Date()
    });

    // Admin Notification
    await db.collection("notifications").add({
      userId: "admin",
      title: "New Order Received",
      message: `New order ${orderId} placed by ${orderData.customerName} for ₹${totalAmount.toFixed(2)}.`,
      type: "Order",
      isRead: false,
      createdAt: new Date()
    });

    res.status(200).json({
      message: "Order placed successfully.",
      orderId,
      order: orderData
    });
  } catch (error) {
    console.error("Checkout process failed:", error);
    res.status(500).json({ message: "Checkout failed.", error: error.message });
  }
});

// Update Order Status (Admin)
router.put("/:orderId/status", verifyToken, verifyAdmin, async (req, res) => {
  const { orderId } = req.params;
  const { status, note, courierName, trackingNumber } = req.body;

  try {
    const orderRef = db.collection("orders").doc(orderId);
    const orderDoc = await orderRef.get();

    if (!orderDoc.exists) {
      return res.status(404).json({ message: "Order not found." });
    }

    const orderData = orderDoc.data();
    const updatedTimeline = [
      ...orderData.statusTimeline,
      { status, timestamp: new Date(), note: note || `Order marked as ${status}.` }
    ];

    const updatePayload = {
      orderStatus: status,
      statusTimeline: updatedTimeline
    };

    if (status === "Shipped") {
      updatePayload.courierName = courierName || "Courier";
      updatePayload.trackingNumber = trackingNumber || "";
    }

    if (status === "Delivered" && orderData.paymentMethod === "COD") {
      updatePayload.paymentStatus = "Paid";
    }

    await orderRef.update(updatePayload);

    // Send customer status update notification
    await db.collection("notifications").add({
      userId: orderData.customerId,
      title: `Order Update: ${status}`,
      message: `Your order ${orderId} status has been updated to ${status}.${
        status === "Shipped" && trackingNumber ? ` Courier: ${courierName}, Tracking: ${trackingNumber}` : ""
      }`,
      type: "Order",
      isRead: false,
      createdAt: new Date()
    });

    res.status(200).json({ message: `Order status updated to ${status}.` });
  } catch (error) {
    console.error("Failed to update status:", error);
    res.status(500).json({ message: "Status update failed.", error: error.message });
  }
});

// Customer Request Return
router.post("/:orderId/return", verifyToken, async (req, res) => {
  const { orderId } = req.params;
  const { reason, comment } = req.body;

  try {
    const orderRef = db.collection("orders").doc(orderId);
    const orderDoc = await orderRef.get();

    if (!orderDoc.exists) {
      return res.status(404).json({ message: "Order not found." });
    }

    const orderData = orderDoc.data();
    if (orderData.customerId !== req.user.uid) {
      return res.status(403).json({ message: "Unauthorized return request." });
    }

    if (orderData.orderStatus !== "Delivered") {
      return res.status(400).json({ message: "Only delivered items can be returned." });
    }

    // Create a return request document
    const returnId = "RET-" + Math.floor(100000 + Math.random() * 900000);
    await db.collection("returns").doc(returnId).set({
      id: returnId,
      orderId,
      customerId: req.user.uid,
      customerName: orderData.customerName,
      items: orderData.items,
      reason,
      comment: comment || "",
      status: "Pending",
      createdAt: new Date()
    });

    // Update order state
    await orderRef.update({
      orderStatus: "Returned", // marked return requested
      statusTimeline: [
        ...orderData.statusTimeline,
        { status: "Returned", timestamp: new Date(), note: `Return requested: ${reason}.` }
      ]
    });

    // Admin alert
    await db.collection("notifications").add({
      userId: "admin",
      title: "Return Request Received",
      message: `Return requested for order ${orderId} by ${orderData.customerName}. Reason: ${reason}`,
      type: "Return",
      isRead: false,
      createdAt: new Date()
    });

    res.status(200).json({ message: "Return request submitted successfully.", returnId });
  } catch (error) {
    console.error("Return request failed:", error);
    res.status(500).json({ message: "Failed to submit return request.", error: error.message });
  }
});

// Approve/Reject Return (Admin)
router.put("/returns/:returnId/moderate", verifyToken, verifyAdmin, async (req, res) => {
  const { returnId } = req.params;
  const { status, rejectReason } = req.body; // Approved / Rejected

  try {
    const returnRef = db.collection("returns").doc(returnId);
    const returnDoc = await returnRef.get();

    if (!returnDoc.exists) {
      return res.status(404).json({ message: "Return request not found." });
    }

    const rData = returnDoc.data();
    await returnRef.update({
      status,
      rejectReason: rejectReason || null,
      resolvedAt: new Date()
    });

    const orderRef = db.collection("orders").doc(rData.orderId);
    const orderDoc = await orderRef.get();
    const orderData = orderDoc.data();

    let orderStatusNote = "";
    if (status === "Approved") {
      orderStatusNote = "Return request approved. Refund initiated (Stub trigger).";
      
      // Update order status
      await orderRef.update({
        orderStatus: "Returned",
        paymentStatus: "Failed", // Refunded
        statusTimeline: [
          ...orderData.statusTimeline,
          { status: "Refund Initiated", timestamp: new Date(), note: "Refund process stub triggered successfully." }
        ]
      });

      // Send refund notifications
      await db.collection("notifications").add({
        userId: rData.customerId,
        title: "Refund Initiated",
        message: `Your return request for order ${rData.orderId} has been approved. A refund of ₹${orderData.totalAmount.toFixed(2)} has been initiated.`,
        type: "Return",
        isRead: false,
        createdAt: new Date()
      });
    } else {
      orderStatusNote = `Return request rejected. Reason: ${rejectReason}`;
      await orderRef.update({
        statusTimeline: [
          ...orderData.statusTimeline,
          { status: "Return Rejected", timestamp: new Date(), note: orderStatusNote }
        ]
      });

      await db.collection("notifications").add({
        userId: rData.customerId,
        title: "Return Request Rejected",
        message: `Your return request for order ${rData.orderId} was declined. Reason: ${rejectReason}`,
        type: "Return",
        isRead: false,
        createdAt: new Date()
      });
    }

    res.status(200).json({ message: `Return request marked as ${status}.` });
  } catch (error) {
    console.error("Moderating return failed:", error);
    res.status(500).json({ message: "Return moderation failed.", error: error.message });
  }
});

export default router;
