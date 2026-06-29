import express from "express";
import { db } from "../config/firebase.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { verifyAdmin } from "../middleware/adminMiddleware.js";

const router = express.Router();

// Fetch settings (Public)
router.get("/", async (req, res) => {
  try {
    if (!db) {
      // Return offline defaults
      return res.status(200).json({
        storeName: "Mohey",
        storeLogo: "",
        contactEmail: "support@mohey.com",
        whatsAppNumber: "+919876543210",
        socialLinks: { facebook: "", instagram: "", twitter: "" },
        returnPolicy: "Items can be returned within 7 days of delivery. Must be unused and in original packaging.",
        deliveryCharges: { freeAbove: 2500, flatRate: 150 },
        gstPercentage: 5
      });
    }

    const settingsDoc = await db.collection("settings").doc("global").get();
    if (!settingsDoc.exists) {
      const defaultSettings = {
        storeName: "Mohey",
        storeLogo: "",
        contactEmail: "support@mohey.com",
        whatsAppNumber: "+919876543210",
        socialLinks: { facebook: "", instagram: "", twitter: "" },
        returnPolicy: "Items can be returned within 7 days of delivery. Must be unused and in original packaging.",
        deliveryCharges: { freeAbove: 2500, flatRate: 150 },
        gstPercentage: 5,
        updatedAt: new Date()
      };
      await db.collection("settings").doc("global").set(defaultSettings);
      return res.status(200).json(defaultSettings);
    }

    res.status(200).json(settingsDoc.data());
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch settings.", error: error.message });
  }
});

// Update settings (Admin Only)
router.put("/", verifyToken, verifyAdmin, async (req, res) => {
  const {
    storeName,
    storeLogo,
    contactEmail,
    whatsAppNumber,
    socialLinks,
    returnPolicy,
    deliveryCharges,
    gstPercentage
  } = req.body;

  try {
    const updateData = {
      storeName,
      storeLogo,
      contactEmail,
      whatsAppNumber,
      socialLinks,
      returnPolicy,
      deliveryCharges: {
        freeAbove: parseFloat(deliveryCharges?.freeAbove || 2500),
        flatRate: parseFloat(deliveryCharges?.flatRate || 150)
      },
      gstPercentage: parseFloat(gstPercentage || 5),
      updatedAt: new Date()
    };

    await db.collection("settings").doc("global").set(updateData, { merge: true });
    res.status(200).json({ message: "Store settings updated successfully.", settings: updateData });
  } catch (error) {
    res.status(500).json({ message: "Failed to update settings.", error: error.message });
  }
});

export default router;
