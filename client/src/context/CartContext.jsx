import React, { createContext, useContext, useState, useEffect } from "react";
import { useAuth } from "./AuthContext";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../services/firebase";

const CartContext = createContext();

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const [cartItems, setCartItems] = useState([]);
  const [coupon, setCoupon] = useState(null); // { code, type, value, minOrderValue }

  // Load cart from LocalStorage on mount
  useEffect(() => {
    const localCart = localStorage.getItem("mohey_cart");
    if (localCart) {
      try {
        setCartItems(JSON.parse(localCart));
      } catch (e) {
        console.error("Failed parsing local cart", e);
      }
    }
  }, []);

  // Sync cart with Firestore if logged in
  useEffect(() => {
    const fetchFirestoreCart = async () => {
      if (currentUser) {
        try {
          const docRef = doc(db, "carts", currentUser.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists() && docSnap.data().items) {
            const firestoreItems = docSnap.data().items;
            // Merge local and firestore cart if local cart has items
            setCartItems((prev) => {
              if (prev.length > 0) {
                // If local cart exists, merge or prioritize local
                const merged = [...prev];
                firestoreItems.forEach((fItem) => {
                  const exists = merged.find(
                    (m) =>
                      m.productId === fItem.productId &&
                      m.color === fItem.color &&
                      m.size === fItem.size
                  );
                  if (!exists) {
                    merged.push(fItem);
                  }
                });
                return merged;
              }
              return firestoreItems;
            });
          }
        } catch (error) {
          console.error("Error fetching Firestore cart:", error);
        }
      }
    };
    fetchFirestoreCart();
  }, [currentUser]);

  // Persist cart changes
  useEffect(() => {
    localStorage.setItem("mohey_cart", JSON.stringify(cartItems));

    const syncToFirestore = async () => {
      if (currentUser) {
        try {
          const docRef = doc(db, "carts", currentUser.uid);
          await setDoc(docRef, { items: cartItems, updatedAt: new Date() }, { merge: true });
        } catch (error) {
          console.error("Error syncing cart to Firestore:", error);
        }
      }
    };

    const timer = setTimeout(() => {
      syncToFirestore();
    }, 1000); // debounce database syncs

    return () => clearTimeout(timer);
  }, [cartItems, currentUser]);

  const addToCart = (product, color, size, quantity = 1) => {
    setCartItems((prev) => {
      const existingIndex = prev.findIndex(
        (item) =>
          item.productId === product.id &&
          item.color === color &&
          item.size === size
      );

      if (existingIndex > -1) {
        const newCart = [...prev];
        newCart[existingIndex].quantity += quantity;
        return newCart;
      } else {
        return [
          ...prev,
          {
            productId: product.id,
            name: product.name,
            color,
            size,
            quantity,
            price: product.price,
            image: product.images[0] || "",
            category: product.category,
            fabric: product.fabric
          }
        ];
      }
    });
  };

  const removeFromCart = (productId, color, size) => {
    setCartItems((prev) =>
      prev.filter(
        (item) =>
          !(item.productId === productId && item.color === color && item.size === size)
      )
    );
  };

  const updateQuantity = (productId, color, size, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId, color, size);
      return;
    }
    setCartItems((prev) =>
      prev.map((item) =>
        item.productId === productId && item.color === color && item.size === size
          ? { ...item, quantity }
          : item
      )
    );
  };

  const clearCart = () => {
    setCartItems([]);
    setCoupon(null);
  };

  const applyCoupon = (couponObj) => {
    setCoupon(couponObj);
  };

  const removeCoupon = () => {
    setCoupon(null);
  };

  // Calculations
  const getSubtotal = () => {
    return cartItems.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const getDiscount = () => {
    const subtotal = getSubtotal();
    if (!coupon) return 0;
    if (subtotal < coupon.minOrderValue) return 0;

    if (coupon.type === "percentage") {
      return (subtotal * coupon.value) / 100;
    } else if (coupon.type === "flat") {
      return Math.min(coupon.value, subtotal);
    }
    return 0;
  };

  const getDeliveryCharges = () => {
    const subtotal = getSubtotal();
    if (subtotal === 0) return 0;
    // Free delivery above ₹2500, otherwise ₹150 flat rate
    return subtotal >= 2500 ? 0 : 150;
  };

  const getGST = () => {
    const subtotal = getSubtotal();
    const discount = getDiscount();
    // 5% standard GST on sarees after discounts
    const taxableAmount = Math.max(0, subtotal - discount);
    return taxableAmount * 0.05;
  };

  const getTotal = () => {
    const subtotal = getSubtotal();
    const discount = getDiscount();
    const delivery = getDeliveryCharges();
    const gst = getGST();
    return Math.max(0, subtotal - discount + delivery + gst);
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        coupon,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        applyCoupon,
        removeCoupon,
        getSubtotal,
        getDiscount,
        getDeliveryCharges,
        getGST,
        getTotal
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
