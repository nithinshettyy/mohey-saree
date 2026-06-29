import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MapPin, ShoppingBag, CreditCard, CheckCircle2, ChevronRight, Info, AlertTriangle, ShieldCheck } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { db } from "../../services/firebase";
import { doc, getDoc, collection, setDoc, addDoc } from "firebase/firestore";
import { initiatePayment } from "../../services/paymentService";

const INDIAN_STATES = [
  "Andhra Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", 
  "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", 
  "Maharashtra", "Odisha", "Punjab", "Rajasthan", "Tamil Nadu", "Telangana", 
  "Uttar Pradesh", "Uttarakhand", "West Bengal", "Delhi"
];

export default function Checkout() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const {
    cartItems,
    coupon,
    clearCart,
    getSubtotal,
    getDiscount,
    getDeliveryCharges,
    getGST,
    getTotal
  } = useCart();

  // Steps state: 1: Address, 2: Review & Pay, 3: Success
  const [step, setStep] = useState(1);
  const [placedOrder, setPlacedOrder] = useState(null);

  // Address forms state
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressIndex, setSelectedAddressIndex] = useState(-1);
  const [newAddress, setNewAddress] = useState({
    name: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "Karnataka",
    postalCode: "",
    country: "India"
  });

  const [paymentMethod, setPaymentMethod] = useState("cod"); // cod, razorpay, phonepe
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // Load user saved addresses
  useEffect(() => {
    const fetchAddresses = async () => {
      if (currentUser) {
        try {
          const docRef = doc(db, "customers", currentUser.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists() && docSnap.data().addresses) {
            const addrs = docSnap.data().addresses;
            setSavedAddresses(addrs);
            // Auto-select default address
            const defaultIdx = addrs.findIndex(a => a.isDefault);
            if (defaultIdx > -1) {
              setSelectedAddressIndex(defaultIdx);
            } else if (addrs.length > 0) {
              setSelectedAddressIndex(0);
            }
          }
        } catch (e) {
          console.error("Failed to load customer addresses:", e);
        }
      }
    };
    fetchAddresses();
  }, [currentUser]);

  // Redirect if cart is empty (unless we are showing success page)
  useEffect(() => {
    if (cartItems.length === 0 && step !== 3) {
      navigate("/shop");
    }
  }, [cartItems, step, navigate]);

  const handleNewAddressChange = (e) => {
    const { name, value } = e.target;
    setNewAddress(prev => ({ ...prev, [name]: value }));
  };

  const handleNextStep = () => {
    // Validate Step 1 Address
    if (selectedAddressIndex === -1) {
      if (!newAddress.name || !newAddress.phone || !newAddress.addressLine1 || !newAddress.city || !newAddress.postalCode) {
        setErrorMsg("Please fill in all required shipping address fields.");
        return;
      }
    }
    setErrorMsg("");
    setStep(2);
  };

  const handlePlaceOrder = async () => {
    if (!acceptTerms) {
      setErrorMsg("You must accept the terms and conditions to proceed.");
      return;
    }

    setErrorMsg("");
    setLoading(true);

    try {
      const activeAddress = selectedAddressIndex > -1 
        ? savedAddresses[selectedAddressIndex] 
        : newAddress;

      const orderPayload = {
        items: cartItems,
        shippingAddress: activeAddress,
        couponApplied: coupon ? coupon.code : null,
        paymentMethod: paymentMethod.toUpperCase(),
      };

      // 1. Trigger Payment Gateway Stub
      const paymentRes = await initiatePayment(paymentMethod, orderPayload);
      if (!paymentRes.success) {
        throw new Error("Payment authorization failed.");
      }

      // 2. Submit order to backend API
      const token = currentUser ? await currentUser.getIdToken() : "";
      const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000";

      let orderResult;
      try {
        const response = await fetch(`${apiBase}/api/orders/checkout`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify(orderPayload)
        });

        const data = await response.json();
        if (response.ok) {
          orderResult = data.order;
        } else {
          throw new Error(data.message || "Backend checkout failed.");
        }
      } catch (err) {
        console.warn("Express server unavailable. Draping direct Firestore order creation.");
        // Frontend direct Firestore write fallback
        const mockOrderId = "MHY-" + Math.floor(100000 + Math.random() * 900000);
        const fbOrderPayload = {
          id: mockOrderId,
          customerId: currentUser ? currentUser.uid : "guest-user",
          customerName: activeAddress.name,
          customerEmail: currentUser ? currentUser.email : "guest@mohey.com",
          customerPhone: activeAddress.phone,
          items: cartItems,
          shippingAddress: activeAddress,
          couponApplied: coupon ? coupon.code : null,
          discountAmount: getDiscount(),
          deliveryCharges: getDeliveryCharges(),
          gstAmount: getGST(),
          totalAmount: getTotal(),
          paymentMethod: paymentMethod.toUpperCase(),
          paymentStatus: paymentMethod === "cod" ? "Pending" : "Paid",
          orderStatus: "Pending",
          statusTimeline: [
            { status: "Pending", timestamp: new Date(), note: "Order placed. Awaiting merchant confirmation." }
          ],
          createdAt: new Date()
        };

        // Write order
        await setDoc(doc(db, "orders", mockOrderId), fbOrderPayload);

        // Deduct stock in background
        cartItems.forEach(async (item) => {
          try {
            const pRef = doc(db, "products", item.productId);
            const pSnap = await getDoc(pRef);
            if (pSnap.exists()) {
              const pData = pSnap.data();
              const stockKey = `${item.color}_${item.size}`;
              const currentStock = pData.stock[stockKey] || 0;
              const newStockMap = { ...pData.stock };
              newStockMap[stockKey] = Math.max(0, currentStock - item.quantity);
              
              await setDoc(pRef, {
                stock: newStockMap,
                totalStock: Math.max(0, pData.totalStock - item.quantity),
                soldCount: (pData.soldCount || 0) + item.quantity
              }, { merge: true });
            }
          } catch(err2) {
            console.error("Deduct stock error", err2);
          }
        });

        // Add client-side in-app notifications
        if (currentUser) {
          await addDoc(collection(db, "notifications"), {
            userId: currentUser.uid,
            title: "Order Placed",
            message: `Your order ${mockOrderId} has been successfully placed!`,
            type: "Order",
            isRead: false,
            createdAt: new Date()
          });
        }

        // Admin alert
        await addDoc(collection(db, "notifications"), {
          userId: "admin",
          title: "New Order Received",
          message: `New order ${mockOrderId} placed by ${activeAddress.name} for ₹${getTotal().toFixed(2)}.`,
          type: "Order",
          isRead: false,
          createdAt: new Date()
        });

        orderResult = fbOrderPayload;
      }

      setPlacedOrder(orderResult);
      clearCart();
      setStep(3);
    } catch (err) {
      console.error("Checkout submission error:", err);
      setErrorMsg(err.message || "Failed to submit checkout. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      
      {/* Checkout Steps Header */}
      {step < 3 && (
        <div className="flex items-center justify-center space-x-4 mb-10 text-xs sm:text-sm font-semibold tracking-wider text-slate-400 select-none">
          <span className={`${step === 1 ? "text-primary border-b-2 border-primary pb-1" : ""}`}>1. DELIVERY ADDRESS</span>
          <ChevronRight size={14} />
          <span className={`${step === 2 ? "text-primary border-b-2 border-primary pb-1" : ""}`}>2. REVIEW & PAYMENT</span>
        </div>
      )}

      {/* Main Grid for Steps 1 and 2 */}
      {step < 3 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* STEP 1: Address form */}
          {step === 1 && (
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-sm">
                <h2 className="text-base font-bold text-slate-800 uppercase tracking-wider mb-5 flex items-center">
                  <MapPin size={18} className="text-primary mr-2.5" /> Shipping Destination
                </h2>

                {/* Saved addresses dropdown */}
                {savedAddresses.length > 0 && (
                  <div className="mb-6 space-y-2">
                    <label className="text-xs font-semibold text-slate-700 block">Select Saved Address</label>
                    <select
                      value={selectedAddressIndex}
                      onChange={(e) => setSelectedAddressIndex(parseInt(e.target.value))}
                      className="w-full bg-cream border border-slate-200 rounded-lg p-3 text-xs focus:outline-none focus:border-primary cursor-pointer text-slate-700"
                    >
                      <option value="-1">-- Ship to a New Address --</option>
                      {savedAddresses.map((addr, idx) => (
                        <option key={idx} value={idx}>
                          {addr.name} ({addr.city}, {addr.state}) {addr.isDefault ? "[Default]" : ""}
                        </option>
                      ))}
                    </select>

                    {selectedAddressIndex > -1 && (
                      <div className="mt-4 p-4 bg-cream/50 rounded-lg text-xs text-slate-600 space-y-1 font-light border border-slate-100">
                        <p className="font-bold text-slate-800">{savedAddresses[selectedAddressIndex].name}</p>
                        <p>{savedAddresses[selectedAddressIndex].addressLine1}</p>
                        {savedAddresses[selectedAddressIndex].addressLine2 && <p>{savedAddresses[selectedAddressIndex].addressLine2}</p>}
                        <p>{savedAddresses[selectedAddressIndex].city}, {savedAddresses[selectedAddressIndex].state} - {savedAddresses[selectedAddressIndex].postalCode}</p>
                        <p>Phone: {savedAddresses[selectedAddressIndex].phone}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* New address Form */}
                {selectedAddressIndex === -1 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-fade-in">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 block">Recipient Name *</label>
                      <input
                        type="text"
                        name="name"
                        value={newAddress.name}
                        onChange={handleNewAddressChange}
                        placeholder="Jane Doe"
                        className="w-full bg-cream border border-slate-200 rounded-lg px-3 py-2.5 text-xs focus:outline-none focus:border-primary"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 block">Phone Number *</label>
                      <input
                        type="text"
                        name="phone"
                        value={newAddress.phone}
                        onChange={handleNewAddressChange}
                        placeholder="9876543210"
                        className="w-full bg-cream border border-slate-200 rounded-lg px-3 py-2.5 text-xs focus:outline-none focus:border-primary"
                        required
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-xs font-semibold text-slate-700 block">Address Line 1 *</label>
                      <input
                        type="text"
                        name="addressLine1"
                        value={newAddress.addressLine1}
                        onChange={handleNewAddressChange}
                        placeholder="Flat, House no., Building, Company"
                        className="w-full bg-cream border border-slate-200 rounded-lg px-3 py-2.5 text-xs focus:outline-none focus:border-primary"
                        required
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-xs font-semibold text-slate-700 block">Address Line 2 (Optional)</label>
                      <input
                        type="text"
                        name="addressLine2"
                        value={newAddress.addressLine2}
                        onChange={handleNewAddressChange}
                        placeholder="Area, Colony, Street, Sector"
                        className="w-full bg-cream border border-slate-200 rounded-lg px-3 py-2.5 text-xs focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 block">City *</label>
                      <input
                        type="text"
                        name="city"
                        value={newAddress.city}
                        onChange={handleNewAddressChange}
                        placeholder="Bengaluru"
                        className="w-full bg-cream border border-slate-200 rounded-lg px-3 py-2.5 text-xs focus:outline-none focus:border-primary"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 block">State *</label>
                      <select
                        name="state"
                        value={newAddress.state}
                        onChange={handleNewAddressChange}
                        className="w-full bg-cream border border-slate-200 rounded-lg p-2.5 text-xs focus:outline-none focus:border-primary cursor-pointer text-slate-700"
                      >
                        {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 block">Pin Code *</label>
                      <input
                        type="text"
                        name="postalCode"
                        value={newAddress.postalCode}
                        onChange={handleNewAddressChange}
                        placeholder="560001"
                        className="w-full bg-cream border border-slate-200 rounded-lg px-3 py-2.5 text-xs focus:outline-none focus:border-primary"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 block">Country</label>
                      <input
                        type="text"
                        name="country"
                        value={newAddress.country}
                        className="w-full bg-slate-100 border border-slate-200 rounded-lg px-3 py-2.5 text-xs text-slate-500"
                        disabled
                      />
                    </div>
                  </div>
                )}

                {errorMsg && <p className="text-[11px] text-red-500 font-semibold mt-4">{errorMsg}</p>}

                <button
                  onClick={handleNextStep}
                  className="mt-8 bg-primary hover:bg-primary-light text-cream px-8 py-3 rounded-lg text-xs font-semibold tracking-wider uppercase transition-all"
                >
                  Deliver to this address
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Review & Payment Options */}
          {step === 2 && (
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-sm space-y-6">
                
                {/* Delivery details display */}
                <div className="pb-5 border-b border-slate-100 flex justify-between items-start">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">Delivery Address</h3>
                    <p className="text-xs text-slate-500 font-light mt-1">
                      {selectedAddressIndex > -1 ? savedAddresses[selectedAddressIndex].name : newAddress.name} •{" "}
                      {selectedAddressIndex > -1 ? savedAddresses[selectedAddressIndex].city : newAddress.city}
                    </p>
                  </div>
                  <button onClick={() => setStep(1)} className="text-[10px] font-bold text-primary uppercase hover:underline">
                    Edit
                  </button>
                </div>

                {/* Payment Selection */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-4 flex items-center">
                    <CreditCard size={18} className="text-primary mr-2" /> Payment Method
                  </h3>

                  <div className="space-y-3">
                    <label className="flex items-center border border-slate-200 hover:border-primary p-4 rounded-lg cursor-pointer bg-white transition-all select-none">
                      <input
                        type="radio"
                        name="payment"
                        value="cod"
                        checked={paymentMethod === "cod"}
                        onChange={() => setPaymentMethod("cod")}
                        className="h-4 w-4 text-primary focus:ring-primary mr-4"
                      />
                      <div>
                        <p className="text-xs font-bold text-slate-800 uppercase">Cash on Delivery (COD)</p>
                        <p className="text-[10px] text-slate-400 font-light mt-0.5">Pay in cash upon delivery. Recommended choice.</p>
                      </div>
                    </label>

                    <label className="flex items-center border border-slate-200 hover:border-primary p-4 rounded-lg cursor-pointer bg-white transition-all select-none">
                      <input
                        type="radio"
                        name="payment"
                        value="razorpay"
                        checked={paymentMethod === "razorpay"}
                        onChange={() => setPaymentMethod("razorpay")}
                        className="h-4 w-4 text-primary focus:ring-primary mr-4"
                      />
                      <div>
                        <p className="text-xs font-bold text-slate-800 uppercase">Razorpay (Stub)</p>
                        <p className="text-[10px] text-slate-400 font-light mt-0.5">Simulate payment via credit/debit card, UPI, Netbanking.</p>
                      </div>
                    </label>

                    <label className="flex items-center border border-slate-200 hover:border-primary p-4 rounded-lg cursor-pointer bg-white transition-all select-none">
                      <input
                        type="radio"
                        name="payment"
                        value="phonepe"
                        checked={paymentMethod === "phonepe"}
                        onChange={() => setPaymentMethod("phonepe")}
                        className="h-4 w-4 text-primary focus:ring-primary mr-4"
                      />
                      <div>
                        <p className="text-xs font-bold text-slate-800 uppercase">PhonePe (Stub)</p>
                        <p className="text-[10px] text-slate-400 font-light mt-0.5">Simulate instant QR code/UPI checkout.</p>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Terms checkbox */}
                <div className="pt-4 border-t border-slate-100">
                  <label className="flex items-start text-xs text-slate-500 font-light cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={acceptTerms}
                      onChange={() => setAcceptTerms(!acceptTerms)}
                      className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary mr-3 mt-0.5"
                    />
                    <span>
                      I agree to the{" "}
                      <a href="#" className="text-primary font-semibold hover:underline">
                        Terms & Conditions
                      </a>
                      , returns policy, and standard shipping guidelines of Mohey.
                    </span>
                  </label>
                </div>

                {errorMsg && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-xs flex items-center">
                    <AlertTriangle size={15} className="mr-2" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Checkout Trigger */}
                <button
                  onClick={handlePlaceOrder}
                  disabled={loading}
                  className="w-full bg-primary hover:bg-primary-light text-cream py-4 rounded-lg text-xs font-semibold tracking-widest uppercase transition-all shadow-lg hover:shadow-primary/20 flex items-center justify-center"
                >
                  {loading ? "PROCESSING TRANSACTION..." : paymentMethod === "cod" ? "PLACE ORDER (COD)" : "PROCEED TO PAY"}
                </button>

              </div>
            </div>
          )}

          {/* RIGHT SIDE: ORDER SUMMARY (STICKY PANEL) */}
          <div className="space-y-6">
            <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm sticky top-24">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-4 pb-3 border-b border-slate-100 flex items-center">
                <ShoppingBag size={16} className="text-primary mr-2" /> Order Summary
              </h2>

              {/* Items lists */}
              <div className="space-y-3.5 max-h-60 overflow-y-auto mb-4 pb-4 border-b border-slate-100">
                {cartItems.map((item, idx) => (
                  <div key={idx} className="flex items-center text-xs justify-between">
                    <div className="flex items-center overflow-hidden pr-3">
                      <img src={item.image} alt={item.name} className="w-10 h-13 object-cover rounded bg-slate-50 border border-slate-100 flex-shrink-0" />
                      <div className="ml-3 overflow-hidden">
                        <h4 className="font-semibold text-slate-800 truncate">{item.name}</h4>
                        <p className="text-[10px] text-slate-400 font-light mt-0.5">{item.color} • Qty {item.quantity}</p>
                      </div>
                    </div>
                    <span className="font-bold text-slate-900 flex-shrink-0">
                      ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>

              {/* Price Calculations */}
              <div className="space-y-2.5 text-xs text-slate-500">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-medium text-slate-800">₹{getSubtotal().toLocaleString("en-IN")}</span>
                </div>
                {getDiscount() > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Coupon Discount</span>
                    <span>- ₹{getDiscount().toLocaleString("en-IN")}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>GST (5%)</span>
                  <span className="font-medium text-slate-800">₹{getGST().toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery Charges</span>
                  <span className="font-medium text-slate-800">
                    {getDeliveryCharges() === 0 ? <span className="text-emerald-600 font-bold uppercase text-[10px]">Free</span> : `₹${getDeliveryCharges()}`}
                  </span>
                </div>
                
                <div className="flex justify-between border-t border-slate-200 pt-3.5 text-sm font-bold text-slate-900">
                  <span>Grand Total</span>
                  <span className="text-base text-primary">₹{getTotal().toLocaleString("en-IN")}</span>
                </div>
              </div>

              {/* Info panel */}
              <div className="bg-cream border border-accent/10 rounded p-3 mt-4 text-[10px] text-slate-500 flex items-start font-light leading-relaxed">
                <Info size={14} className="text-accent mr-2.5 mt-0.5 flex-shrink-0" />
                <span>Estimated dispatch is within 48 hours. Secure packaging guarantees pristine handloom state.</span>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* ========================================================
          STEP 3: ORDER CONFIRMED / SUCCESS SCREEN
         ======================================================== */}
      {step === 3 && placedOrder && (
        <div className="max-w-xl mx-auto text-center py-16 px-4 bg-white border border-slate-200 rounded-xl shadow-xl space-y-6 animate-scale-up">
          <CheckCircle2 size={64} className="mx-auto text-emerald-500 fill-emerald-50" />
          
          <div className="space-y-2">
            <h2 className="text-2xl font-bold font-heading text-slate-800 tracking-wider">ORDER CONFIRMED!</h2>
            <p className="text-xs text-slate-400 font-light">Thank you for shopping at Mohey Silks. We are preparing your order.</p>
          </div>

          <div className="bg-cream border border-slate-100 rounded-lg p-5 text-left text-xs space-y-3 font-light text-slate-600">
            <div className="flex justify-between font-semibold text-slate-800 pb-2 border-b border-slate-200">
              <span>Order Reference ID</span>
              <span className="text-primary">{placedOrder.id}</span>
            </div>
            <div className="flex justify-between">
              <span>Date Placed</span>
              <span>{new Date().toLocaleDateString("en-IN")}</span>
            </div>
            <div className="flex justify-between">
              <span>Payment Mode</span>
              <span>{placedOrder.paymentMethod} ({placedOrder.paymentStatus})</span>
            </div>
            <div className="flex justify-between">
              <span>Delivery Recipient</span>
              <span>{placedOrder.shippingAddress.name}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-200 font-semibold text-slate-800 text-sm">
              <span>Amount Transacted</span>
              <span className="text-primary">₹{placedOrder.totalAmount.toLocaleString("en-IN")}</span>
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row gap-4">
            <Link
              to="/orders"
              className="flex-1 bg-white border border-primary text-primary py-3 rounded-lg text-xs font-semibold uppercase tracking-wider hover:bg-cream transition-all"
            >
              Track Deliveries
            </Link>
            
            <Link
              to="/shop"
              className="flex-1 bg-primary hover:bg-primary-light text-cream py-3 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      )}

    </div>
  );
}
