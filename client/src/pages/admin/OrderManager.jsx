import React, { useState, useEffect } from "react";
import { Search, Eye, X, CheckCircle, Package, Truck, Award, AlertTriangle, Loader2 } from "lucide-react";
import { db } from "../../services/firebase";
import { collection, getDocs, doc, updateDoc, addDoc } from "firebase/firestore";

const TABS = ["All", "Pending", "Confirmed", "Packed", "Shipped", "Delivered", "Cancelled", "Returned"];

export default function OrderManager() {
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Detailed Modal state
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [courierName, setCourierName] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [submittingAction, setSubmittingAction] = useState(false);

  // Load orders
  const loadOrdersList = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, "orders"));
      setOrders(
        snap.docs
          .map(doc => ({ id: doc.id, ...doc.data() }))
          .sort((a, b) => b.createdAt?.seconds - a.createdAt?.seconds)
      );
    } catch (e) {
      console.error("Failed loading admin orders list:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrdersList();
  }, []);

  // Filter orders by tab and search
  useEffect(() => {
    let result = [...orders];

    if (activeTab !== "All") {
      result = result.filter(o => o.orderStatus === activeTab);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(o =>
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q)
      );
    }

    setFilteredOrders(result);
  }, [orders, activeTab, searchQuery]);

  const handleUpdateStatus = async (status, note = "") => {
    if (!selectedOrder) return;
    setSubmittingAction(true);

    try {
      // API Backend integration or Direct update fallback
      const token = ""; // Fetch token if needed or call directly since admin is logged in
      const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000";

      let success = false;
      try {
        const response = await fetch(`${apiBase}/api/orders/${selectedOrder.id}/status`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status, note, courierName, trackingNumber })
        });
        if (response.ok) success = true;
      } catch (err) {
        console.warn("Express status update endpoint offline. Direct updating Firestore.");
        
        // Direct write update
        const orderRef = doc(db, "orders", selectedOrder.id);
        const updatedTimeline = [
          ...(selectedOrder.statusTimeline || []),
          { status, timestamp: new Date(), note: note || `Order status marked as ${status}.` }
        ];

        const payload = {
          orderStatus: status,
          statusTimeline: updatedTimeline
        };

        if (status === "Shipped") {
          payload.courierName = courierName || "Courier Dispatch";
          payload.trackingNumber = trackingNumber || "";
        }

        if (status === "Delivered" && selectedOrder.paymentMethod === "COD") {
          payload.paymentStatus = "Paid";
        }

        await updateDoc(orderRef, payload);

        // Add client notification log
        await addDoc(collection(db, "notifications"), {
          userId: selectedOrder.customerId,
          title: `Order Update: ${status}`,
          message: `Your order ${selectedOrder.id} status has been updated to ${status}.${
            status === "Shipped" && trackingNumber ? ` Courier: ${courierName}, Tracking AWB: ${trackingNumber}` : ""
          }`,
          type: "Order",
          isRead: false,
          createdAt: new Date()
        });

        success = true;
      }

      if (success) {
        setCourierName("");
        setTrackingNumber("");
        loadOrdersList();
        setSelectedOrder(null);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmittingAction(false);
    }
  };

  const getStatusBadgeStyles = (status) => {
    const defaultStyles = "bg-slate-100 text-slate-700 border-slate-200";
    const statusMap = {
      Pending: "bg-amber-50 text-amber-700 border-amber-200",
      Confirmed: "bg-blue-50 text-blue-700 border-blue-200",
      Packed: "bg-indigo-50 text-indigo-700 border-indigo-200",
      Shipped: "bg-purple-50 text-purple-700 border-purple-200",
      Delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
      Cancelled: "bg-rose-50 text-rose-700 border-rose-200",
      Returned: "bg-slate-50 text-slate-600 border-slate-200"
    };
    return statusMap[status] || defaultStyles;
  };

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold font-heading text-slate-800 tracking-wider">ORDERS MANAGER</h1>
        <p className="text-xs text-slate-400 mt-0.5">Manage customer checkout logs, statuses, and dispatch labels</p>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search by Order ID, Name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-lg pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:border-primary shadow-sm"
          />
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        </div>

        {/* Status filtering tabs */}
        <div className="flex space-x-1 border-b border-slate-200/80 overflow-x-auto w-full sm:w-auto pb-1 scrollbar-thin">
          {TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3.5 py-1.5 text-xs font-bold rounded uppercase whitespace-nowrap transition-all ${
                activeTab === tab 
                  ? "bg-primary text-cream" 
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm animate-fade-in">
        {loading ? (
          <div className="flex h-[35vh] items-center justify-center">
            <Loader2 className="animate-spin text-primary mr-2" size={20} />
            <span className="text-xs text-slate-500 font-semibold tracking-wider">Loading orders catalog...</span>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="text-center py-16 text-xs text-slate-400 font-light italic">No orders found in this category.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-cream border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="p-4">Order ID</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Date</th>
                  <th className="p-4 text-center">Items</th>
                  <th className="p-4">Total</th>
                  <th className="p-4">Payment</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 w-20 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-light text-slate-600">
                {filteredOrders.map(order => {
                  const date = order.createdAt?.seconds 
                    ? new Date(order.createdAt.seconds * 1000) 
                    : new Date(order.createdAt);
                  const totalQty = order.items.reduce((acc, curr) => acc + curr.quantity, 0);

                  return (
                    <tr key={order.id} className="hover:bg-slate-50/50">
                      <td className="p-4 font-mono font-bold text-slate-800 uppercase">{order.id}</td>
                      <td className="p-4 font-medium text-slate-700">{order.customerName}</td>
                      <td className="p-4">{date.toLocaleDateString("en-IN")}</td>
                      <td className="p-4 text-center font-mono font-bold">{totalQty}</td>
                      <td className="p-4 font-medium text-slate-900">₹{order.totalAmount.toLocaleString("en-IN")}</td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                          order.paymentStatus === "Paid" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                        }`}>
                          {order.paymentStatus} ({order.paymentMethod})
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded border text-[9px] font-bold uppercase tracking-wider ${getStatusBadgeStyles(order.orderStatus)}`}>
                          {order.orderStatus}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="text-slate-400 hover:text-primary transition-colors"
                          title="View Details"
                        >
                          <Eye size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================
          DETAILED ORDER MODAL & ACTION SHEET
         ======================================================== */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px]" onClick={() => setSelectedOrder(null)} />
          <div className="bg-white rounded-xl shadow-2xl border border-slate-100 max-w-4xl w-full h-[90vh] flex flex-col z-10 animate-scale-up">
            
            <div className="px-6 py-4 bg-cream border-b border-slate-100 flex justify-between items-center flex-shrink-0">
              <h3 className="text-sm font-bold text-slate-800 tracking-wider uppercase">
                Order details: {selectedOrder.id}
              </h3>
              <button onClick={() => setSelectedOrder(null)} className="text-slate-400 hover:text-slate-600 focus:outline-none">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Left Side: Summary and Address */}
              <div className="space-y-6">
                
                {/* Customer Info */}
                <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl space-y-1.5">
                  <h4 className="font-bold text-slate-800 uppercase tracking-wide text-[10px]">Customer Profile</h4>
                  <p className="font-semibold text-slate-700">{selectedOrder.customerName}</p>
                  <p className="font-light">{selectedOrder.customerEmail} • Phone: {selectedOrder.customerPhone || "N/A"}</p>
                </div>

                {/* Shipping Address */}
                <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl space-y-1.5 font-light leading-relaxed">
                  <h4 className="font-bold text-slate-800 uppercase tracking-wide text-[10px]">Delivery Destination</h4>
                  <p>{selectedOrder.shippingAddress.addressLine1}</p>
                  {selectedOrder.shippingAddress.addressLine2 && <p>{selectedOrder.shippingAddress.addressLine2}</p>}
                  <p>{selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} - {selectedOrder.shippingAddress.postalCode}</p>
                </div>

                {/* Product items ordered */}
                <div className="space-y-3.5">
                  <h4 className="font-bold text-slate-800 uppercase tracking-wide text-[10px]">Ordered Items</h4>
                  {selectedOrder.items.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                      <div className="flex items-center">
                        <img src={item.image} alt={item.name} className="w-9 h-11 object-cover rounded border border-slate-200 bg-slate-50" />
                        <div className="ml-3">
                          <h5 className="font-semibold text-slate-800">{item.name}</h5>
                          <p className="text-[10px] text-slate-400 font-light mt-0.5">{item.color} • Size {item.size} • Qty {item.quantity}</p>
                        </div>
                      </div>
                      <span className="font-bold text-slate-900">₹{(item.price * item.quantity).toLocaleString("en-IN")}</span>
                    </div>
                  ))}
                </div>

                {/* Billing totals */}
                <div className="bg-cream border border-slate-200/50 p-4 rounded-xl space-y-2 text-xs text-slate-500">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-medium text-slate-800">₹{selectedOrder.subtotal?.toLocaleString("en-IN") || selectedOrder.totalAmount.toLocaleString("en-IN")}</span>
                  </div>
                  {selectedOrder.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-600">
                      <span>Discount</span>
                      <span>- ₹{selectedOrder.discountAmount.toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>GST (5%)</span>
                    <span className="font-medium text-slate-800">₹{selectedOrder.gstAmount?.toLocaleString("en-IN") || "0"}</span>
                  </div>
                  <div className="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-2.5">
                    <span>Grand Total</span>
                    <span className="text-primary">₹{selectedOrder.totalAmount.toLocaleString("en-IN")}</span>
                  </div>
                </div>

              </div>

              {/* Right Side: Action timeline controls */}
              <div className="space-y-6 md:border-l md:border-slate-100 md:pl-6">
                
                <div>
                  <h4 className="font-bold text-slate-800 uppercase tracking-wide text-[10px] mb-3">Merchant Actions</h4>
                  
                  {/* Status buttons based on current state */}
                  {selectedOrder.orderStatus === "Pending" && (
                    <button
                      onClick={() => handleUpdateStatus("Confirmed", "Order confirmed by Mohey Team.")}
                      disabled={submittingAction}
                      className="w-full bg-primary text-cream py-3 rounded-lg font-semibold tracking-wider uppercase hover:bg-primary-light transition-all flex items-center justify-center mb-3"
                    >
                      Confirm Order
                    </button>
                  )}

                  {selectedOrder.orderStatus === "Confirmed" && (
                    <button
                      onClick={() => handleUpdateStatus("Packed", "Order successfully packaged and sorted.")}
                      disabled={submittingAction}
                      className="w-full bg-primary text-cream py-3 rounded-lg font-semibold tracking-wider uppercase hover:bg-primary-light transition-all flex items-center justify-center mb-3"
                    >
                      Mark Packed
                    </button>
                  )}

                  {selectedOrder.orderStatus === "Packed" && (
                    <div className="space-y-3.5 border border-slate-200 p-4 rounded-lg bg-cream">
                      <p className="font-bold text-slate-700 text-[10px] uppercase">Shipment Dispatch details</p>
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-500 block">Courier Name</label>
                        <input
                          type="text"
                          value={courierName}
                          onChange={(e) => setCourierName(e.target.value)}
                          placeholder="Delhivery / Shiprocket"
                          className="w-full bg-white border border-slate-200 rounded p-1.5 text-xs focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-500 block">Tracking ID (AWB)</label>
                        <input
                          type="text"
                          value={trackingNumber}
                          onChange={(e) => setTrackingNumber(e.target.value)}
                          placeholder="AWB123456789"
                          className="w-full bg-white border border-slate-200 rounded p-1.5 text-xs focus:outline-none"
                        />
                      </div>
                      <button
                        onClick={() => handleUpdateStatus("Shipped", `Dispatched via ${courierName || "Courier"}. AWB: ${trackingNumber}`)}
                        disabled={submittingAction || !trackingNumber}
                        className="w-full bg-primary text-cream py-2.5 rounded font-semibold text-[10px] tracking-wider uppercase hover:bg-primary-light transition-all"
                      >
                        Dispatch Package
                      </button>
                    </div>
                  )}

                  {selectedOrder.orderStatus === "Shipped" && (
                    <button
                      onClick={() => handleUpdateStatus("Delivered", "Package successfully delivered to recipient.")}
                      disabled={submittingAction}
                      className="w-full bg-emerald-600 text-cream py-3 rounded-lg font-semibold tracking-wider uppercase hover:bg-emerald-500 transition-all flex items-center justify-center mb-3 animate-pulse"
                    >
                      Mark Delivered
                    </button>
                  )}

                  {/* Cancel option */}
                  {selectedOrder.orderStatus !== "Delivered" && selectedOrder.orderStatus !== "Cancelled" && selectedOrder.orderStatus !== "Returned" && (
                    <button
                      onClick={() => {
                        const reason = window.prompt("Reason for cancellation:");
                        if (reason !== null) {
                          handleUpdateStatus("Cancelled", `Cancelled: ${reason || "Cancelled by admin."}`);
                        }
                      }}
                      disabled={submittingAction}
                      className="w-full border border-red-500 text-red-500 py-3.5 rounded-lg font-semibold tracking-wider uppercase hover:bg-red-50 transition-colors"
                    >
                      Cancel Order
                    </button>
                  )}
                </div>

                {/* Timeline display */}
                <div className="space-y-3.5">
                  <h4 className="font-bold text-slate-800 uppercase tracking-wide text-[10px]">History Logs</h4>
                  <div className="space-y-3 border-l border-slate-200 pl-4 ml-2">
                    {selectedOrder.statusTimeline && selectedOrder.statusTimeline.map((item, idx) => (
                      <div key={idx} className="relative text-xs">
                        {/* Dot indicator */}
                        <div className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-primary border border-white" />
                        <p className="font-bold text-slate-800">{item.status}</p>
                        <p className="text-slate-500 font-light mt-0.5">{item.note}</p>
                        <span className="text-[9px] text-slate-400 block mt-0.5">
                          {item.timestamp?.seconds ? new Date(item.timestamp.seconds * 1000).toLocaleString() : new Date(item.timestamp).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
