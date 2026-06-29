import { auth } from "../config/firebase.js";

export const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Unauthorized. No token provided." });
  }

  const token = authHeader.split(" ")[1];
  try {
    if (!auth) {
      // Development fallback if Firebase admin not fully set up
      console.warn("WARNING: Firebase auth object not initialized. Bypassing check in development.");
      req.user = { uid: "dev-user-uid", email: "dev@mohey.com", role: "admin" };
      return next();
    }

    const decodedToken = await auth.verifyIdToken(token);
    req.user = decodedToken;
    next();
  } catch (error) {
    console.error("Token verification failed:", error);
    return res.status(403).json({ message: "Forbidden. Invalid or expired token." });
  }
};
