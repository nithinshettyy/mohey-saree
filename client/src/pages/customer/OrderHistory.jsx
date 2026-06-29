import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { db } from "../../services/firebase";
import { collection, query, where, orderBy, getDocs } from "firebase/firestore";
import { generateInvoicePDF } from "../../utils/invoiceGenerator";
import { ShoppingBag, Eye, Download, Truck, Calendar } from "lucide-react";

export default function OrderHistory() {
  const { currentUser } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      if (currentUser) {
        setLoading(true);
        try {
          const q = query(
            collection(db, "orders"),
            where("customerId", "==", currentUser.uid),
            orderBy("createdAt", "desc")
          );
          const snap = await getDocs(q);
          setOrders(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        } catch (e) {
          console.error("Failed to load customer orders:", e);
          // Fallback loading all orders without sorting if index is missing in dev console
          try {
            const fallbackQuery = query(collection(db, "orders"), where("customerId", "==", currentUser.uid));
            const fallbackSnap = await getDocs(fallbackQuery);
            setOrders(
              fallbackSnap.docs
                .map(doc => ({ id: doc.id, ...doc.data() }))
                .sort((a, b) => b.createdAt.seconds - a.createdAt.seconds)
            );
          } catch(e2) {
            console.error("Secondary fallback failed too:", e2);
          }
        } finally {
          setLoading(false);
        }
      }
    };
    fetchOrders();
  }, [currentUser]);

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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      
      {/* Page Title */}
      <div className="border-b border-slate-200 pb-5 mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold font-heading text-slate-800 tracking-wider">ORDER HISTORY</h1>
        <p className="text-xs text-slate-400 mt-1 font-light">View and track all your past orders</p>
      </div>

      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-28 bg-slate-100 rounded-xl" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-20 bg-white border border-slate-100 rounded-xl shadow-sm">
          <ShoppingBag size={48} className="mx-auto text-slate-200 stroke-[1] mb-4" />
          <h3 className="text-sm font-semibold text-slate-700 tracking-wider uppercase">No Orders Placed Yet</h3>
          <p className="text-xs text-slate-400 max-w-xs mx-auto mt-2">Explore our collections and make your first buy to see orders here.</p>
          <Link
            to="/shop"
            className="mt-6 inline-block bg-primary text-cream px-6 py-2.5 rounded text-xs font-semibold hover:bg-primary-light transition-all"
          >
            Go Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const date = order.createdAt?.seconds 
              ? new Date(order.createdAt.seconds * 1000) 
              : new Date(order.createdAt);
            const totalQty = order.items.reduce((acc, curr) => acc + curr.quantity, 0);

            return (
              <div
                key={order.id}
                className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
              >
                {/* Details summary */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-xs font-bold text-slate-800 tracking-wide uppercase">Order: {order.id}</span>
                    <span className={`text-[9px] font-bold border px-2 py-0.5 rounded uppercase tracking-wider ${getStatusBadgeStyles(order.orderStatus)}`}>
                      {order.orderStatus}
                    </span>
                  </div>

                  <div className="flex items-center space-x-6 text-[11px] text-slate-500 font-light">
                    <span className="flex items-center"><Calendar size={12} className="mr-1.5" /> {date.toLocaleDateString("en-IN")}</span>
                    <span>{totalQty} {totalQty > 1 ? "Sarees" : "Saree"}</span>
                    <span className="font-semibold text-slate-800">Total: ₹{order.totalAmount.toLocaleString("en-IN")}</span>
                  </div>

                  {/* Thumbnail Row */}
                  <div className="flex space-x-2 mt-2">
                    {order.items.slice(0, 4).map((item, idx) => (
                      <img
                        key={idx}
                        src={item.image}
                        alt="thumbnail"
                        className="w-8 h-10 object-cover rounded border border-slate-100 bg-slate-50"
                        title={item.name}
                      />
                    ))}
                    {order.items.length > 4 && (
                      <div className="w-8 h-10 rounded border border-slate-100 bg-slate-50 flex items-center justify-center text-[10px] font-bold text-slate-500">
                        +{order.items.length - 4}
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions Panel */}
                <div className="flex items-center space-x-3 w-full md:w-auto border-t md:border-t-0 border-slate-100 pt-3 md:pt-0">
                  <Link
                    to={`/order/${order.id}`}
                    className="flex-1 md:flex-none border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2 rounded text-[11px] font-bold uppercase tracking-wider flex items-center justify-center transition-colors"
                  >
                    <Eye size={12} className="mr-2" /> View Details
                  </Link>

                  <button
                    onClick={() => generateInvoicePDF(order)}
                    className="flex-1 md:flex-none bg-primary/10 hover:bg-primary/20 text-primary px-4 py-2 rounded text-[11px] font-bold uppercase tracking-wider flex items-center justify-center transition-all"
                  >
                    <Download size={12} className="mr-2" /> Invoice
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
