import express from "express";
import { auth } from "../config/firebase.js";
import { authLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

// Elevate user to admin via a master key (convenient alternative to CLI script)
router.post("/set-admin-claim", authLimiter, async (req, res) => {
  const { uid, secretKey } = req.body;

  if (!uid) {
    return res.status(400).json({ message: "UID is required" });
  }

  // Master key bypass check
  const MASTER_SECRET = process.env.ADMIN_SECRET_KEY || "mohey_admin_secret_key_123";
  if (secretKey !== MASTER_SECRET) {
    return res.status(403).json({ message: "Invalid secret key" });
  }

  try {
    if (!auth) {
      return res.status(500).json({ message: "Firebase Auth not initialized on server." });
    }
    await auth.setCustomUserClaims(uid, { role: "admin" });
    res.status(200).json({ message: `Successfully elevated UID ${uid} to Admin.` });
  } catch (error) {
    console.error("Error setting claim:", error);
    res.status(500).json({ message: "Failed to set admin claim.", error: error.message });
  }
});

export default router;
