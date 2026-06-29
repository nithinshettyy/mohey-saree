import { db } from "./firebase";
import { collection, query, where, orderBy, getDocs, addDoc, updateDoc, doc, writeBatch } from "firebase/firestore";

export const addNotification = async (userId, title, message, type = "Order") => {
  try {
    const docRef = await addDoc(collection(db, "notifications"), {
      userId,
      title,
      message,
      type,
      isRead: false,
      createdAt: new Date()
    });
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error("Error creating notification:", error);
    return { success: false, error };
  }
};

export const getUserNotifications = async (userId) => {
  try {
    const q = query(
      collection(db, "notifications"),
      where("userId", "==", userId),
      orderBy("createdAt", "desc")
    );
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error("Error getting notifications:", error);
    return [];
  }
};

export const markAsRead = async (notificationId) => {
  try {
    const docRef = doc(db, "notifications", notificationId);
    await updateDoc(docRef, { isRead: true });
    return { success: true };
  } catch (error) {
    console.error("Error marking notification read:", error);
    return { success: false, error };
  }
};

export const markAllAsRead = async (userId) => {
  try {
    const q = query(
      collection(db, "notifications"),
      where("userId", "==", userId),
      where("isRead", "==", false)
    );
    const snap = await getDocs(q);
    const batch = writeBatch(db);
    snap.docs.forEach(d => {
      batch.update(doc(db, "notifications", d.id), { isRead: true });
    });
    await batch.commit();
    return { success: true };
  } catch (error) {
    console.error("Error marking all notifications read:", error);
    return { success: false, error };
  }
};
