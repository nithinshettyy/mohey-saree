import express from "express";
import { db } from "../config/firebase.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { verifyAdmin } from "../middleware/adminMiddleware.js";

const router = express.Router();

router.get("/dashboard", verifyToken, verifyAdmin, async (req, res) => {
  try {
    if (!db) {
      return res.status(500).json({ message: "Database offline" });
    }

    // Get order counts
    const ordersSnap = await db.collection("orders").get();
    const orders = ordersSnap.docs.map(doc => doc.data());

    // Get return requests
    const returnsSnap = await db.collection("returns").get();
    const returnsCount = returnsSnap.size;

    // Get products for low stock
    const productsSnap = await db.collection("products").get();
    const products = productsSnap.docs.map(doc => doc.data());
    const lowStockCount = products.filter(p => p.totalStock < 5).length;

    // Calculate dates
    const now = new Date();
    const todayStr = now.toDateString();
    const thisMonth = now.getMonth();
    const thisYear = now.getFullYear();

    let todaySales = 0;
    let monthlySales = 0;
    let totalOrders = orders.length;
    let pendingOrders = 0;
    let cancelledOrders = 0;

    // Chart aggregations
    const salesLast30Days = {};
    const revenueLast6Months = {};
    const productSales = {};

    // Initialize last 30 days keys
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      salesLast30Days[d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })] = 0;
    }

    // Initialize last 6 months keys
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(now.getMonth() - i);
      revenueLast6Months[d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })] = 0;
    }

    orders.forEach(order => {
      const orderDate = new Date(order.createdAt.seconds * 1000);
      const orderAmount = order.totalAmount || 0;

      // Statuses
      if (order.orderStatus === "Pending") pendingOrders++;
      if (order.orderStatus === "Cancelled") cancelledOrders++;

      // Today
      if (orderDate.toDateString() === todayStr && order.orderStatus !== "Cancelled") {
        todaySales += orderAmount;
      }

      // This Month
      if (orderDate.getMonth() === thisMonth && orderDate.getFullYear() === thisYear && order.orderStatus !== "Cancelled") {
        monthlySales += orderAmount;
      }

      // 30 days line chart
      const dayKey = orderDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      if (dayKey in salesLast30Days && order.orderStatus !== "Cancelled") {
        salesLast30Days[dayKey] += orderAmount;
      }

      // 6 months bar chart
      const monthKey = orderDate.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      if (monthKey in revenueLast6Months && order.orderStatus !== "Cancelled") {
        revenueLast6Months[monthKey] += orderAmount;
      }

      // Top products sales count
      if (order.orderStatus !== "Cancelled") {
        order.items.forEach(item => {
          productSales[item.name] = (productSales[item.name] || 0) + item.quantity;
        });
      }
    });

    // Formatting 30 Days chart
    const formatted30Days = Object.entries(salesLast30Days).map(([date, revenue]) => ({
      date,
      revenue
    }));

    // Formatting 6 Months chart
    const formatted6Months = Object.entries(revenueLast6Months).map(([month, revenue]) => ({
      month,
      revenue
    }));

    // Formatting Top Products (Top 5)
    const formattedTopProducts = Object.entries(productSales)
      .map(([name, sold]) => ({ name, sold }))
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 5);

    // Format most viewed products list (from products collection)
    const mostViewedProducts = products
      .map(p => ({ name: p.name, views: p.viewCount || 0, price: p.price, category: p.category }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 5);

    // Pie chart order status breakdown
    const statusCounts = {
      Pending: 0,
      Confirmed: 0,
      Packed: 0,
      Shipped: 0,
      Delivered: 0,
      Cancelled: 0,
      Returned: 0
    };
    orders.forEach(o => {
      if (o.orderStatus in statusCounts) {
        statusCounts[o.orderStatus]++;
      }
    });
    const formattedStatusPie = Object.entries(statusCounts).map(([status, count]) => ({
      name: status,
      value: count
    })).filter(item => item.value > 0);

    // Returning vs New customers ratio
    const customerMap = {};
    orders.forEach(o => {
      customerMap[o.customerId] = (customerMap[o.customerId] || 0) + 1;
    });
    let returningCount = 0;
    let newCustomerCount = 0;
    Object.values(customerMap).forEach(count => {
      if (count > 1) returningCount++;
      else newCustomerCount++;
    });

    res.status(200).json({
      kpis: {
        todaySales: parseFloat(todaySales.toFixed(2)),
        monthlySales: parseFloat(monthlySales.toFixed(2)),
        totalOrders,
        pendingOrders,
        cancelledOrders,
        returnRequests: returnsCount,
        lowStockItems: lowStockCount
      },
      charts: {
        sales30Days: formatted30Days,
        revenue6Months: formatted6Months,
        topProducts: formattedTopProducts,
        mostViewed: mostViewedProducts,
        statusPie: formattedStatusPie,
        customerRatio: [
          { name: "Returning Customers", value: returningCount },
          { name: "New Customers", value: newCustomerCount }
        ]
      }
    });
  } catch (error) {
    console.error("Dashboard analytics error:", error);
    res.status(500).json({ message: "Failed to generate dashboard analytics.", error: error.message });
  }
});

export default router;
