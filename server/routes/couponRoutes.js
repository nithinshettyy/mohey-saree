import express from "express";
import { db } from "../config/firebase.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { verifyAdmin } from "../middleware/adminMiddleware.js";

const router = express.Router();

// Validate Coupon (Public / Customer Checkout)
router.post("/validate", async (req, res) => {
  const { code, subtotal } = req.body;

  if (!code || !subtotal) {
    return res.status(400).json({ message: "Code and subtotal are required." });
  }

  try {
    if (!db) {
      // Offline mock for safety/dev
      const mockCoupons = {
        FIRST10: { type: "percentage", value: 10, minOrderValue: 1000 },
        FESTIVE20: { type: "percentage", value: 20, minOrderValue: 2000 },
        WELCOME15: { type: "percentage", value: 15, minOrderValue: 1500 }
      };
      const found = mockCoupons[code.toUpperCase()];
      if (found) {
        if (subtotal < found.minOrderValue) {
          return res.status(400).json({ message: `Minimum purchase of ₹${found.minOrderValue} required.` });
        }
        return res.status(200).json({ valid: true, ...found });
      }
      return res.status(400).json({ message: "Invalid coupon code." });
    }

    const couponRef = db.collection("coupons").doc(code.toUpperCase());
    const couponDoc = await couponRef.get();

    if (!couponDoc.exists) {
      return res.status(400).json({ message: "Invalid coupon code." });
    }

    const coupon = couponDoc.data();

    if (!coupon.isActive) {
      return res.status(400).json({ message: "This coupon is currently inactive." });
    }

    if (new Date(coupon.expiryDate) < new Date()) {
      return res.status(400).json({ message: "This coupon has expired." });
    }

    if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) {
      return res.status(400).json({ message: "This coupon has reached its usage limit." });
    }

    if (subtotal < coupon.minOrderValue) {
      return res.status(400).json({ message: `Minimum purchase of ₹${coupon.minOrderValue} required.` });
    }

    res.status(200).json({
      valid: true,
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      minOrderValue: coupon.minOrderValue
    });
  } catch (error) {
    console.error("Coupon validation error:", error);
    res.status(500).json({ message: "Failed to validate coupon.", error: error.message });
  }
});

// List All Coupons (Admin Only)
router.get("/", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const snap = await db.collection("coupons").get();
    const coupons = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.status(200).json(coupons);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch coupons.", error: error.message });
  }
});

// Create Coupon (Admin Only)
router.post("/", verifyToken, verifyAdmin, async (req, res) => {
  const { code, type, value, minOrderValue, expiryDate, usageLimit } = req.body;

  if (!code || !type || !value || !minOrderValue || !expiryDate) {
    return res.status(400).json({ message: "Missing required coupon fields." });
  }

  const couponCode = code.toUpperCase();
  try {
    await db.collection("coupons").doc(couponCode).set({
      code: couponCode,
      type,
      value: parseFloat(value),
      minOrderValue: parseFloat(minOrderValue),
      expiryDate,
      usageLimit: usageLimit ? parseInt(usageLimit) : null,
      usageCount: 0,
      isActive: true,
      createdAt: new Date()
    });
    res.status(201).json({ message: "Coupon created successfully." });
  } catch (error) {
    res.status(500).json({ message: "Failed to create coupon.", error: error.message });
  }
});

// Toggle Coupon Active Status (Admin Only)
router.put("/:code/toggle", verifyToken, verifyAdmin, async (req, res) => {
  const { code } = req.params;
  const { isActive } = req.body;

  try {
    await db.collection("coupons").doc(code.toUpperCase()).update({ isActive });
    res.status(200).json({ message: `Coupon ${isActive ? "enabled" : "disabled"} successfully.` });
  } catch (error) {
    res.status(500).json({ message: "Failed to update coupon status.", error: error.message });
  }
});

// Delete Coupon (Admin Only)
router.delete("/:code", verifyToken, verifyAdmin, async (req, res) => {
  const { code } = req.params;

  try {
    await db.collection("coupons").doc(code.toUpperCase()).delete();
    res.status(200).json({ message: "Coupon deleted successfully." });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete coupon.", error: error.message });
  }
});

export default router;
