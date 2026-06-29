import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { X, Plus, Minus, Trash2, Tag, ShoppingBag, ArrowRight } from "lucide-react";
import { useCart } from "../context/CartContext";

export default function CartDrawer({ isOpen, onClose }) {
  const navigate = useNavigate();
  const {
    cartItems,
    coupon,
    updateQuantity,
    removeFromCart,
    applyCoupon,
    removeCoupon,
    getSubtotal,
    getDiscount,
    getDeliveryCharges,
    getGST,
    getTotal
  } = useCart();

  const [couponInput, setCouponInput] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loadingCoupon, setLoadingCoupon] = useState(false);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;

    setErrorMsg("");
    setSuccessMsg("");
    setLoadingCoupon(true);

    try {
      const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000";
      const response = await fetch(`${apiBase}/api/coupons/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponInput.trim(),
          subtotal: getSubtotal()
        })
      });

      const data = await response.json();
      if (response.ok && data.valid) {
        applyCoupon(data);
        setSuccessMsg(`Coupon "${data.code}" applied successfully!`);
        setCouponInput("");
      } else {
        setErrorMsg(data.message || "Failed to validate coupon.");
      }
    } catch (err) {
      console.warn("Fallback to local validation for coupons.");
      // Local fallback
      const codeUpper = couponInput.trim().toUpperCase();
      const mockCoupons = {
        FIRST10: { code: "FIRST10", type: "percentage", value: 10, minOrderValue: 1000 },
        FESTIVE20: { code: "FESTIVE20", type: "percentage", value: 20, minOrderValue: 2000 },
        WELCOME15: { code: "WELCOME15", type: "percentage", value: 15, minOrderValue: 1500 }
      };

      const matched = mockCoupons[codeUpper];
      if (matched) {
        if (getSubtotal() < matched.minOrderValue) {
          setErrorMsg(`Minimum purchase of ₹${matched.minOrderValue} required.`);
        } else {
          applyCoupon(matched);
          setSuccessMsg(`Coupon "${matched.code}" applied successfully (local)!`);
          setCouponInput("");
        }
      } else {
        setErrorMsg("Invalid coupon code.");
      }
    } finally {
      setLoadingCoupon(false);
    }
  };

  const handleCheckoutClick = () => {
    onClose();
    navigate("/checkout");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[3px] transition-opacity" onClick={onClose} />

      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        {/* Drawer Panel */}
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col h-full animate-slide-in">
          
          {/* Drawer Header */}
          <div className="px-6 py-5 bg-cream border-b border-accent/15 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <ShoppingBag size={20} className="text-primary" />
              <h2 className="text-base font-bold text-slate-800 tracking-wider">YOUR BAG</h2>
              <span className="bg-primary text-cream text-[10px] font-bold px-2 py-0.5 rounded-full">
                {cartItems.reduce((acc, curr) => acc + curr.quantity, 0)}
              </span>
            </div>
            <button onClick={onClose} className="text-slate-400 hover:text-primary transition-colors focus:outline-none">
              <X size={22} />
            </button>
          </div>

          {/* Drawer Body: Cart Items */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            {cartItems.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center pb-12">
                <ShoppingBag size={64} className="text-slate-200 stroke-[1] mb-4" />
                <h3 className="text-sm font-semibold text-slate-700 tracking-wider uppercase">Your bag is empty</h3>
                <p className="text-xs text-slate-400 max-w-xs mt-2">Looks like you haven't added anything to your cart yet. Explore our exquisite weaves.</p>
                <button
                  onClick={() => {
                    onClose();
                    navigate("/shop");
                  }}
                  className="mt-6 bg-primary text-cream px-6 py-2.5 rounded text-xs font-semibold hover:bg-primary-light transition-all"
                >
                  Start Shopping
                </button>
              </div>
            ) : (
              cartItems.map((item, index) => (
                <div key={`${item.productId}_${item.color}_${item.size}`} className="flex items-start pb-4 border-b border-slate-100 last:border-0 last:pb-0 animate-fade-in">
                  <img src={item.image} alt={item.name} className="w-16 h-20 object-cover rounded border border-slate-100 bg-slate-50 flex-shrink-0" />
                  
                  <div className="ml-4 flex-1">
                    <div className="flex justify-between items-start">
                      <h4 className="text-xs font-semibold text-slate-800 line-clamp-1 leading-snug">{item.name}</h4>
                      <button
                        onClick={() => removeFromCart(item.productId, item.color, item.size)}
                        className="text-slate-400 hover:text-red-500 ml-2"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    
                    <p className="text-[10px] text-slate-400 mt-1 uppercase font-light">
                      Color: <span className="font-semibold text-slate-600">{item.color}</span> • Size: <span className="font-semibold text-slate-600">{item.size}</span>
                    </p>

                    <div className="flex justify-between items-center mt-3">
                      {/* Quantity Stepper */}
                      <div className="flex items-center border border-slate-200 rounded">
                        <button
                          onClick={() => updateQuantity(item.productId, item.color, item.size, item.quantity - 1)}
                          className="px-2 py-1 text-slate-500 hover:bg-slate-50"
                        >
                          <Minus size={10} />
                        </button>
                        <span className="px-2.5 text-xs text-slate-800 font-semibold">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.productId, item.color, item.size, item.quantity + 1)}
                          className="px-2 py-1 text-slate-500 hover:bg-slate-50"
                        >
                          <Plus size={10} />
                        </button>
                      </div>

                      {/* Price */}
                      <span className="text-xs font-bold text-slate-900">
                        ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Drawer Footer: Pricing & Checkout */}
          {cartItems.length > 0 && (
            <div className="border-t border-slate-100 bg-cream p-6 space-y-4 flex-shrink-0">
              
              {/* Coupon input */}
              <div className="border-b border-slate-200/60 pb-4">
                {coupon ? (
                  <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 px-3 py-2.5 rounded text-xs">
                    <div className="flex items-center text-emerald-800 font-semibold">
                      <Tag size={14} className="mr-2" />
                      {coupon.code} Applied
                      <span className="ml-1 text-[10px] font-normal">
                        ({coupon.type === "percentage" ? `${coupon.value}%` : `₹${coupon.value}`} off)
                      </span>
                    </div>
                    <button onClick={removeCoupon} className="text-slate-400 hover:text-red-500 text-xs font-bold uppercase tracking-wider">
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex">
                    <input
                      type="text"
                      placeholder="Enter Coupon (FIRST10, FESTIVE20)"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      className="flex-1 bg-white border border-slate-300 text-xs rounded-l px-3 py-2 focus:outline-none focus:border-primary"
                    />
                    <button
                      type="submit"
                      disabled={loadingCoupon}
                      className="bg-primary hover:bg-primary-light text-cream px-4 py-2 text-xs font-bold rounded-r transition-all"
                    >
                      {loadingCoupon ? "..." : "APPLY"}
                    </button>
                  </form>
                )}
                {errorMsg && <p className="text-[10px] text-red-500 mt-1">{errorMsg}</p>}
                {successMsg && <p className="text-[10px] text-emerald-600 mt-1">{successMsg}</p>}
              </div>

              {/* Price list */}
              <div className="space-y-2 text-xs text-slate-500">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-medium text-slate-800">₹{getSubtotal().toLocaleString("en-IN")}</span>
                </div>
                {getDiscount() > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Discount</span>
                    <span>- ₹{getDiscount().toLocaleString("en-IN")}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>GST (5%)</span>
                  <span className="font-medium text-slate-800">₹{getGST().toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated Delivery</span>
                  <span className="font-medium text-slate-800">
                    {getDeliveryCharges() === 0 ? <span className="text-emerald-600 font-bold uppercase tracking-wider text-[10px]">Free</span> : `₹${getDeliveryCharges()}`}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-300/60 pt-3 text-sm font-bold text-slate-900">
                  <span>Total Amount</span>
                  <span className="text-base text-primary">₹{getTotal().toLocaleString("en-IN")}</span>
                </div>
              </div>

              {/* Checkout buttons */}
              <button
                onClick={handleCheckoutClick}
                className="w-full bg-primary hover:bg-primary-light text-cream py-3.5 rounded-lg flex items-center justify-center font-semibold text-xs tracking-widest uppercase transition-all shadow-lg hover:shadow-primary/20"
              >
                Proceed to Checkout
                <ArrowRight size={14} className="ml-2" />
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
