import admin from "firebase-admin";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, "..", ".env") });

const privateKey = process.env.FIREBASE_PRIVATE_KEY
  ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
  : undefined;

if (!process.env.FIREBASE_PROJECT_ID) {
  console.error("Error: FIREBASE_PROJECT_ID is not configured in .env");
  process.exit(1);
}

admin.initializeApp({
  credential: admin.credential.cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: privateKey,
  }),
});

const makeAdmin = async (uid) => {
  try {
    await admin.auth().setCustomUserClaims(uid, { role: "admin" });
    console.log(`Successfully set admin role for user UID: ${uid}`);
    
    // Fetch and check claims to confirm
    const user = await admin.auth().getUser(uid);
    console.log("Current custom claims:", user.customClaims);
    process.exit(0);
  } catch (error) {
    console.error("Error setting custom claim:", error);
    process.exit(1);
  }
};

const uidArg = process.argv[2];
if (!uidArg) {
  console.log("Usage: node make-admin.js <USER_UID>");
  process.exit(1);
}

makeAdmin(uidArg);
