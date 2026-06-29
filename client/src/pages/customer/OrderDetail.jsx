import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { db } from "../../services/firebase";
import { doc, getDoc, updateDoc, addDoc, collection } from "firebase/firestore";
import { generateInvoicePDF } from "../../utils/invoiceGenerator";
import { ArrowLeft, Clock, MapPin, Truck, Award, AlertTriangle, ShieldCheck, Download, Star, X } from "lucide-react";

const RETURN_REASONS = [
  "Wrong item received",
  "Damaged on arrival",
  "Fabric quality issues",
  "Size fitment issues",
  "Changed my mind / Don't want it"
];

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  // Return dialog states
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnReason, setReturnReason] = useState(RETURN_REASONS[0]);
  const [returnComment, setReturnComment] = useState("");
  const [returnSuccess, setReturnSuccess] = useState("");
  const [submittingReturn, setSubmittingReturn] = useState(false);

  useEffect(() => {
    const fetchOrderDetails = async () => {
      setLoading(true);
      try {
        const docRef = doc(db, "orders", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          // Safety verification
          if (currentUser && data.customerId !== currentUser.uid) {
            console.error("Access denied. Customer ID mismatch.");
            setOrder(null);
          } else {
            setOrder(data);
          }
        }
      } catch (e) {
        console.error("Failed loading order details:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchOrderDetails();
  }, [id, currentUser]);

  const handleReturnSubmit = async (e) => {
    e.preventDefault();
    if (!order || submittingReturn) return;

    setSubmittingReturn(true);
    try {
      // Submit order details return request to database API or fallback direct write
      const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000";
      const token = currentUser ? await currentUser.getIdToken() : "";

      let success = false;
      try {
        const response = await fetch(`${apiBase}/api/orders/${order.id}/return`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify({ reason: returnReason, comment: returnComment })
        });
        if (response.ok) success = true;
      } catch (err) {
        console.warn("Express server return endpoint unreachable. Executing direct database return request.");
        
        // Direct write fallback
        const returnId = "RET-" + Math.floor(100000 + Math.random() * 900000);
        await setDoc(doc(db, "returns", returnId), {
          id: returnId,
          orderId: order.id,
          customerId: currentUser.uid,
          customerName: order.customerName,
          items: order.items,
          reason: returnReason,
          comment: returnComment,
          status: "Pending",
          createdAt: new Date()
        });

        // Update order status locally in timeline
        const updatedTimeline = [
          ...(order.statusTimeline || []),
          { status: "Returned", timestamp: new Date(), note: `Return requested: ${returnReason}` }
        ];

        await updateDoc(doc(db, "orders", order.id), {
          orderStatus: "Returned",
          statusTimeline: updatedTimeline
        });

        // Create notification for admin
        await addDoc(collection(db, "notifications"), {
          userId: "admin",
          title: "Return Request Received",
          message: `Return requested for order ${order.id} by ${order.customerName}. Reason: ${returnReason}`,
          type: "Return",
          isRead: false,
          createdAt: new Date()
        });

        success = true;
      }

      if (success) {
        setReturnSuccess("Return request submitted successfully. Our merchant support team will review it shortly.");
        // Refetch order details after timeout
        setTimeout(() => {
          setShowReturnModal(false);
          setReturnSuccess("");
          window.location.reload();
        }, 3000);
      }
    } catch (error) {
      console.error("Return failed:", error);
    } finally {
      setSubmittingReturn(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="animate-pulse space-y-6">
          <div className="h-6 bg-slate-100 rounded w-1/4" />
          <div className="h-40 bg-slate-100 rounded" />
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <AlertTriangle size={48} className="mx-auto text-red-500 mb-4" />
        <h2 className="text-xl font-bold font-heading text-slate-800">ORDER NOT FOUND</h2>
        <p className="text-xs text-slate-400 mt-2">The order reference ID does not exist or you do not have permission to view it.</p>
        <Link to="/orders" className="mt-6 inline-block bg-primary text-cream px-6 py-2.5 rounded text-xs font-semibold">
          Back to Order History
        </Link>
      </div>
    );
  }

  const getTimelineStepIndex = (status) => {
    const steps = ["Pending", "Confirmed", "Packed", "Shipped", "Delivered"];
    return steps.indexOf(status);
  };

  const currentStepIdx = getTimelineStepIndex(order.orderStatus);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Back button & Action Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-center space-x-3.5">
          <Link to="/orders" className="text-slate-400 hover:text-primary transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold font-heading text-slate-800 tracking-wider">ORDER DETAILS</h1>
            <p className="text-xs text-slate-400 mt-0.5">Reference ID: {order.id}</p>
          </div>
        </div>

        <div className="flex space-x-3 w-full sm:w-auto">
          <button
            onClick={() => generateInvoicePDF(order)}
            className="flex-1 sm:flex-none border border-slate-200 hover:bg-slate-50 text-slate-700 px-4.5 py-2.5 rounded text-xs font-bold uppercase tracking-wider flex items-center justify-center transition-colors"
          >
            <Download size={14} className="mr-2" /> Download Invoice
          </button>
          
          {order.orderStatus === "Delivered" && (
            <button
              onClick={() => setShowReturnModal(true)}
              className="flex-1 sm:flex-none bg-primary text-cream hover:bg-primary-light px-4.5 py-2.5 rounded text-xs font-bold uppercase tracking-wider flex items-center justify-center transition-all"
            >
              Request Return
            </button>
          )}
        </div>
      </div>

      {/* 1. ORDER TIMELINE STATUS BAR */}
      {order.orderStatus !== "Cancelled" && order.orderStatus !== "Returned" && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-6">Delivery Timeline</h3>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center relative gap-6 sm:gap-0">
            {/* Connection Line */}
            <div className="hidden sm:block absolute left-6 right-6 top-4 h-0.5 bg-slate-200 z-0" />
            
            {["Placed", "Confirmed", "Packed", "In Transit", "Delivered"].map((lbl, idx) => {
              const active = idx <= currentStepIdx;
              return (
                <div key={lbl} className="flex sm:flex-col items-center text-center relative z-10 space-x-4 sm:space-x-0 w-full sm:w-1/5">
                  <div
                    className={`h-8.5 w-8.5 rounded-full flex items-center justify-center text-xs font-bold border transition-all duration-300 ${
                      active
                        ? "bg-primary border-primary text-cream shadow-md shadow-primary/20"
                        : "bg-white border-slate-200 text-slate-400"
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <div className="sm:mt-3 text-left sm:text-center">
                    <p className={`text-xs font-bold uppercase tracking-wider ${active ? "text-slate-800" : "text-slate-400"}`}>
                      {lbl}
                    </p>
                    {order.statusTimeline && order.statusTimeline[idx] && (
                      <p className="text-[10px] text-slate-400 font-light mt-0.5">
                        {new Date(order.statusTimeline[idx].timestamp.seconds ? order.statusTimeline[idx].timestamp.seconds * 1000 : order.statusTimeline[idx].timestamp).toLocaleDateString("en-IN")}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Cancelled/Returned Warning Alerts */}
      {(order.orderStatus === "Cancelled" || order.orderStatus === "Returned") && (
        <div className="bg-slate-50 border border-slate-200 p-5 rounded-xl flex items-start text-slate-700 text-xs leading-relaxed font-light">
          <AlertTriangle size={18} className="text-primary mr-3.5 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-bold text-slate-800">Order Status: {order.orderStatus}</p>
            <p className="mt-1">
              {order.orderStatus === "Cancelled" 
                ? "This order was cancelled by the client or merchant. If any payment was made, it will be refunded within 3-5 business days."
                : "A return request has been submitted for this order. We will notify you once the return shipment is collected and approved."}
            </p>
          </div>
        </div>
      )}

      {/* 2. SHIPPING & PAYMENT SPLIT PANELS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Shipping address details */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center border-b border-slate-100 pb-2.5">
            <MapPin size={16} className="text-primary mr-2" /> Delivery Address
          </h3>
          <div className="text-xs text-slate-600 space-y-1 font-light leading-relaxed">
            <p className="font-semibold text-slate-800">{order.shippingAddress.name}</p>
            <p>{order.shippingAddress.addressLine1}</p>
            {order.shippingAddress.addressLine2 && <p>{order.shippingAddress.addressLine2}</p>}
            <p>{order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.postalCode}</p>
            <p className="pt-2 text-slate-800 font-medium">Contact: {order.shippingAddress.phone}</p>
          </div>
        </div>

        {/* Courier dispatch details */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center border-b border-slate-100 pb-2.5">
            <Truck size={16} className="text-primary mr-2" /> Dispatch Details
          </h3>
          {order.trackingNumber ? (
            <div className="text-xs text-slate-600 space-y-2.5 font-light leading-relaxed">
              <div>
                <p className="font-semibold text-slate-800">Courier Partner</p>
                <p className="mt-0.5">{order.courierName || "Delhivery Surface"}</p>
              </div>
              <div>
                <p className="font-semibold text-slate-800">AWB Tracking Number</p>
                <p className="mt-0.5 select-all font-mono font-bold text-slate-800">{order.trackingNumber}</p>
              </div>
              <a
                href="#"
                className="inline-block text-primary font-bold hover:underline uppercase tracking-wider text-[10px]"
              >
                Track on Carrier site →
              </a>
            </div>
          ) : (
            <div className="text-xs text-slate-400 font-light italic flex items-center h-20 justify-center">
              Awaiting shipment packaging. Courier details will update shortly.
            </div>
          )}
        </div>

      </div>

      {/* 3. ORDER ITEMS TABLE */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-5 pb-2.5 border-b border-slate-100">
          Items Ordered
        </h3>
        
        <div className="space-y-4.5">
          {order.items.map((item, idx) => (
            <div key={idx} className="flex items-center justify-between text-xs pb-4.5 border-b border-slate-100 last:border-0 last:pb-0">
              <div className="flex items-center overflow-hidden">
                <img src={item.image} alt={item.name} className="w-12 h-15 object-cover rounded bg-slate-50 border border-slate-100" />
                <div className="ml-3.5 overflow-hidden">
                  <h4 className="font-semibold text-slate-800 truncate">{item.name}</h4>
                  <p className="text-[10px] text-slate-400 font-light mt-0.5">Colour: {item.color} • Size: {item.size} • Qty {item.quantity}</p>
                </div>
              </div>
              <span className="font-bold text-slate-900 flex-shrink-0 ml-4">
                ₹{(item.price * item.quantity).toLocaleString("en-IN")}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 4. TOTAL PRICING CALCULATIONS */}
      <div className="flex justify-end">
        <div className="bg-cream border border-slate-200 rounded-xl p-5 w-full sm:w-80 text-xs text-slate-500 space-y-2.5">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span className="font-medium text-slate-800">₹{order.subtotal?.toLocaleString("en-IN") || order.totalAmount?.toLocaleString("en-IN")}</span>
          </div>
          {order.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-600 font-medium">
              <span>Discount</span>
              <span>- ₹{order.discountAmount.toLocaleString("en-IN")}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span>GST (5%)</span>
            <span className="font-medium text-slate-800">₹{order.gstAmount?.toLocaleString("en-IN") || "0"}</span>
          </div>
          <div className="flex justify-between">
            <span>Delivery Fees</span>
            <span className="font-medium text-slate-800">
              {order.deliveryCharges === 0 ? <span className="text-emerald-600 font-bold uppercase text-[9px]">Free</span> : `₹${order.deliveryCharges}`}
            </span>
          </div>
          <div className="flex justify-between border-t border-slate-300 pt-3 text-sm font-bold text-slate-900">
            <span>Grand Total</span>
            <span className="text-base text-primary">₹{order.totalAmount?.toLocaleString("en-IN")}</span>
          </div>
        </div>
      </div>

      {/* ========================================================
          RETURN REQUEST MODAL DIALOG
         ======================================================== */}
      {showReturnModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px]" onClick={() => setShowReturnModal(false)} />
          <div className="bg-white rounded-xl shadow-2xl border border-slate-100 max-w-md w-full p-6 z-10 animate-scale-up">
            
            <div className="flex justify-between items-center mb-5 border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-800 tracking-wider uppercase">
                Return Saree Request
              </h3>
              <button onClick={() => setShowReturnModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleReturnSubmit} className="space-y-4">
              <p className="text-[11px] text-slate-500 leading-relaxed font-light">
                Please select the reason for returning order <strong>{order.id}</strong>. Sarees must be unused, unwashed, and include tags.
              </p>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-700 block">Select Return Reason *</label>
                <select
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  className="w-full bg-cream border border-slate-200 rounded p-2.5 text-xs focus:outline-none focus:border-primary cursor-pointer text-slate-700"
                >
                  {RETURN_REASONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-700 block">Additional Comments (Optional)</label>
                <textarea
                  rows="3"
                  value={returnComment}
                  onChange={(e) => setReturnComment(e.target.value)}
                  placeholder="Detail any defects or wrong items received..."
                  className="w-full bg-cream border border-slate-200 rounded p-2.5 text-xs focus:outline-none focus:border-primary"
                />
              </div>

              {returnSuccess && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 p-3 rounded text-xs">
                  {returnSuccess}
                </div>
              )}

              <button
                type="submit"
                disabled={submittingReturn}
                className="w-full bg-primary hover:bg-primary-light text-cream py-3 rounded text-xs font-semibold tracking-wider uppercase transition-all shadow"
              >
                {submittingReturn ? "SUBMITTING..." : "SUBMIT RETURN"}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
