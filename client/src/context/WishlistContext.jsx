import React, { createContext, useContext, useState, useEffect } from "react";
import { useAuth } from "./AuthContext";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../services/firebase";

const WishlistContext = createContext();

export const useWishlist = () => useContext(WishlistContext);

export const WishlistProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const [wishlistItems, setWishlistItems] = useState([]);

  // Load wishlist from LocalStorage on mount
  useEffect(() => {
    const localWish = localStorage.getItem("mohey_wishlist");
    if (localWish) {
      try {
        setWishlistItems(JSON.parse(localWish));
      } catch (e) {
        console.error("Failed parsing local wishlist", e);
      }
    }
  }, []);

  // Sync wishlist with Firestore if logged in
  useEffect(() => {
    const fetchFirestoreWishlist = async () => {
      if (currentUser) {
        try {
          const docRef = doc(db, "wishlists", currentUser.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists() && docSnap.data().items) {
            const firestoreItems = docSnap.data().items;
            setWishlistItems((prev) => {
              if (prev.length > 0) {
                const merged = [...prev];
                firestoreItems.forEach((fItem) => {
                  const exists = merged.find((m) => m.id === fItem.id);
                  if (!exists) merged.push(fItem);
                });
                return merged;
              }
              return firestoreItems;
            });
          }
        } catch (error) {
          console.error("Error fetching Firestore wishlist:", error);
        }
      }
    };
    fetchFirestoreWishlist();
  }, [currentUser]);

  // Persist changes
  useEffect(() => {
    localStorage.setItem("mohey_wishlist", JSON.stringify(wishlistItems));

    const syncToFirestore = async () => {
      if (currentUser) {
        try {
          const docRef = doc(db, "wishlists", currentUser.uid);
          await setDoc(docRef, { items: wishlistItems, updatedAt: new Date() }, { merge: true });
        } catch (error) {
          console.error("Error syncing wishlist to Firestore:", error);
        }
      }
    };

    const timer = setTimeout(() => {
      syncToFirestore();
    }, 1000); // debounce database syncs

    return () => clearTimeout(timer);
  }, [wishlistItems, currentUser]);

  const toggleWishlist = (product) => {
    setWishlistItems((prev) => {
      const exists = prev.find((item) => item.id === product.id);
      if (exists) {
        return prev.filter((item) => item.id !== product.id);
      } else {
        return [
          ...prev,
          {
            id: product.id,
            name: product.name,
            price: product.price,
            originalPrice: product.originalPrice,
            discount: product.discount,
            images: product.images,
            category: product.category,
            fabric: product.fabric
          }
        ];
      }
    });
  };

  const removeFromWishlist = (productId) => {
    setWishlistItems((prev) => prev.filter((item) => item.id !== productId));
  };

  const isInWishlist = (productId) => {
    return wishlistItems.some((item) => item.id === productId);
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        toggleWishlist,
        removeFromWishlist,
        isInWishlist
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};
