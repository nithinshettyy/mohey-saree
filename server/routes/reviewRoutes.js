import express from "express";
import { db } from "../config/firebase.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { verifyAdmin } from "../middleware/adminMiddleware.js";

const router = express.Router();

// Post a Review (Customer Only - sets status to Pending)
router.post("/", verifyToken, async (req, res) => {
  const { productId, productName, rating, comment } = req.body;

  if (!productId || !productName || !rating || !comment) {
    return res.status(400).json({ message: "All fields are required." });
  }

  try {
    const reviewId = "REV-" + Math.floor(100000 + Math.random() * 900000);
    const newReview = {
      id: reviewId,
      productId,
      productName,
      customerId: req.user.uid,
      customerName: req.user.name || "Valued Customer",
      customerPhoto: req.user.picture || "",
      rating: parseInt(rating),
      comment,
      status: "Pending",
      createdAt: new Date()
    };

    await db.collection("reviews").doc(reviewId).set(newReview);

    // Notify Admin of a new review
    await db.collection("notifications").add({
      userId: "admin",
      title: "New Review Submitted",
      message: `A new ${rating}-star review has been submitted for ${productName} and is pending approval.`,
      type: "User",
      isRead: false,
      createdAt: new Date()
    });

    res.status(201).json({ message: "Review submitted. It will be visible once approved by admin.", reviewId });
  } catch (error) {
    console.error("Submit review error:", error);
    res.status(500).json({ message: "Failed to submit review.", error: error.message });
  }
});

// List All Reviews (Admin Only)
router.get("/", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const snap = await db.collection("reviews").orderBy("createdAt", "desc").get();
    const reviews = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.status(200).json(reviews);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch reviews.", error: error.message });
  }
});

// Moderate Review: Approve / Reject (Admin Only)
router.put("/:reviewId/moderate", verifyToken, verifyAdmin, async (req, res) => {
  const { reviewId } = req.params;
  const { status } = req.body; // "Approved" | "Rejected"

  try {
    const reviewRef = db.collection("reviews").doc(reviewId);
    const rDoc = await reviewRef.get();

    if (!rDoc.exists) {
      return res.status(404).json({ message: "Review not found." });
    }

    const reviewData = rDoc.data();
    await reviewRef.update({ status });

    // If approved, update product average rating
    if (status === "Approved") {
      const prodRef = db.collection("products").doc(reviewData.productId);
      const prodDoc = await prodRef.get();
      
      if (prodDoc.exists) {
        const prodData = prodDoc.data();
        const currentCount = prodData.reviewsCount || 0;
        const currentAvg = prodData.ratings || 0;
        
        const newCount = currentCount + 1;
        const newAvg = ((currentAvg * currentCount) + reviewData.rating) / newCount;

        await prodRef.update({
          reviewsCount: newCount,
          ratings: parseFloat(newAvg.toFixed(1))
        });
      }
    }

    res.status(200).json({ message: `Review marked as ${status} successfully.` });
  } catch (error) {
    console.error("Moderating review error:", error);
    res.status(500).json({ message: "Moderation failed.", error: error.message });
  }
});

// Reply to Review (Admin Only)
router.post("/:reviewId/reply", verifyToken, verifyAdmin, async (req, res) => {
  const { reviewId } = req.params;
  const { reply } = req.body;

  if (!reply) {
    return res.status(400).json({ message: "Reply content cannot be empty." });
  }

  try {
    await db.collection("reviews").doc(reviewId).update({ reply });
    res.status(200).json({ message: "Reply posted successfully." });
  } catch (error) {
    res.status(500).json({ message: "Failed to post reply.", error: error.message });
  }
});

export default router;
