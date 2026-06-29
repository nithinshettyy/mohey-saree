import React, { useState, useEffect } from "react";
import { Plus, Trash2, Tag, Check, X, ToggleLeft, ToggleRight, Loader2, Calendar } from "lucide-react";
import { db } from "../../services/firebase";
import { collection, getDocs, doc, setDoc, deleteDoc, updateDoc } from "firebase/firestore";

export default function CouponManager() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);

  // New Coupon Form Modal state
  const [isOpen, setIsOpen] = useState(false);
  const [couponForm, setCouponForm] = useState({
    code: "",
    type: "percentage", // percentage, flat
    value: 10,
    minOrderValue: 1000,
    expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    usageLimit: 500
  });

  const loadCoupons = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, "coupons"));
      setCoupons(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (e) {
      console.error(e);
      // Mock Fallback
      setCoupons([
        { code: "FIRST10", type: "percentage", value: 10, minOrderValue: 1000, usageCount: 22, usageLimit: 1000, isActive: true, expiryDate: "2027-12-31" },
        { code: "FESTIVE20", type: "percentage", value: 20, minOrderValue: 2000, usageCount: 45, usageLimit: 500, isActive: true, expiryDate: "2027-12-31" }
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setCouponForm(prev => ({ ...prev, [name]: value }));
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    if (!couponForm.code.trim()) return;

    const codeUpper = couponForm.code.trim().toUpperCase();
    try {
      const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000";
      let success = false;
      try {
        const response = await fetch(`${apiBase}/api/coupons`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(couponForm)
        });
        if (response.ok) success = true;
      } catch (err) {
        console.warn("Express coupon endpoint offline. Direct writing to Firestore.");
        
        // Direct write fallback
        await setDoc(doc(db, "coupons", codeUpper), {
          code: codeUpper,
          type: couponForm.type,
          value: parseFloat(couponForm.value),
          minOrderValue: parseFloat(couponForm.minOrderValue),
          expiryDate: couponForm.expiryDate,
          usageLimit: couponForm.usageLimit ? parseInt(couponForm.usageLimit) : null,
          usageCount: 0,
          isActive: true,
          createdAt: new Date()
        });
        success = true;
      }

      if (success) {
        loadCoupons();
        setIsOpen(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleActive = async (code, currentStatus) => {
    try {
      const nextStatus = !currentStatus;
      const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000";
      
      let success = false;
      try {
        const response = await fetch(`${apiBase}/api/coupons/${code}/toggle`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: nextStatus })
        });
        if (response.ok) success = true;
      } catch (err) {
        // Direct write update
        await updateDoc(doc(db, "coupons", code.toUpperCase()), {
          isActive: nextStatus
        });
        success = true;
      }

      if (success) {
        setCoupons(prev =>
          prev.map(c => c.code === code ? { ...c, isActive: nextStatus } : c)
        );
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteCoupon = async (code) => {
    if (window.confirm(`Are you sure you want to delete coupon ${code}?`)) {
      try {
        const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000";
        let success = false;
        try {
          const response = await fetch(`${apiBase}/api/coupons/${code}`, {
            method: "DELETE"
          });
          if (response.ok) success = true;
        } catch (err) {
          // Direct write delete
          await deleteDoc(doc(db, "coupons", code.toUpperCase()));
          success = true;
        }

        if (success) {
          loadCoupons();
        }
      } catch (e) {
        console.error(e);
      }
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header controls */}
      <div className="flex justify-between items-center border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold font-heading text-slate-800 tracking-wider">COUPONS MANAGER</h1>
          <p className="text-xs text-slate-400 mt-0.5">Create discount codes, toggle states, and monitor usages</p>
        </div>
        <button
          onClick={() => setIsOpen(true)}
          className="bg-primary hover:bg-primary-light text-cream px-4 py-2.5 rounded text-xs font-semibold uppercase tracking-wider flex items-center transition-all shadow"
        >
          <Plus size={14} className="mr-2" /> CREATE CODE
        </button>
      </div>

      {/* Coupons Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm animate-fade-in">
        {loading ? (
          <div className="flex h-[30vh] items-center justify-center">
            <Loader2 className="animate-spin text-primary mr-2" size={20} />
            <span className="text-xs text-slate-500 font-semibold tracking-wider">Loading coupons listing...</span>
          </div>
        ) : coupons.length === 0 ? (
          <div className="text-center py-16 text-xs text-slate-400 italic">No coupons created yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-cream border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="p-4">Coupon Code</th>
                  <th className="p-4">Discount Value</th>
                  <th className="p-4">Min. Purchase</th>
                  <th className="p-4">Expiry Date</th>
                  <th className="p-4 text-center">Usages</th>
                  <th className="p-4">State</th>
                  <th className="p-4 w-28 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-light text-slate-600">
                {coupons.map(c => {
                  const hasExpired = new Date(c.expiryDate) < new Date();
                  return (
                    <tr key={c.code} className="hover:bg-slate-50/50">
                      <td className="p-4 font-mono font-bold text-slate-800 uppercase flex items-center">
                        <Tag size={13} className="mr-2 text-primary/70" /> {c.code}
                      </td>
                      <td className="p-4 font-semibold text-slate-700">
                        {c.type === "percentage" ? `${c.value}% OFF` : `₹${c.value} OFF`}
                      </td>
                      <td className="p-4">₹{c.minOrderValue.toLocaleString("en-IN")}</td>
                      <td className="p-4">
                        <span className={`flex items-center ${hasExpired ? "text-red-500 font-medium" : ""}`}>
                          <Calendar size={12} className="mr-1.5" />
                          {c.expiryDate} {hasExpired && "(Expired)"}
                        </span>
                      </td>
                      <td className="p-4 text-center font-mono font-semibold">
                        {c.usageCount} / {c.usageLimit || "∞"}
                      </td>
                      <td className="p-4">
                        <button
                          onClick={() => handleToggleActive(c.code, c.isActive)}
                          className="focus:outline-none"
                          title={c.isActive ? "Disable coupon" : "Enable coupon"}
                        >
                          {c.isActive ? (
                            <ToggleRight className="text-primary fill-primary/10" size={32} />
                          ) : (
                            <ToggleLeft className="text-slate-300" size={32} />
                          )}
                        </button>
                      </td>
                      <td className="p-4 text-center">
                        <button
                          onClick={() => handleDeleteCoupon(c.code)}
                          className="text-slate-400 hover:text-red-500 transition-colors"
                          title="Delete Coupon"
                        >
                          <Trash2 size={14} />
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
          CREATE NEW COUPON MODAL
         ======================================================== */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px]" onClick={() => setIsOpen(false)} />
          <div className="bg-white rounded-xl shadow-2xl border border-slate-100 max-w-md w-full p-6 z-10 animate-scale-up">
            
            <div className="flex justify-between items-center mb-5 border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-800 tracking-wider uppercase">
                Create Discount Code
              </h3>
              <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-slate-600 focus:outline-none">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateCoupon} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-700 block">Coupon Code *</label>
                <input
                  type="text"
                  name="code"
                  value={couponForm.code}
                  onChange={handleInputChange}
                  placeholder="e.g. DIWALI30"
                  className="w-full bg-cream border border-slate-200 rounded p-2.5 text-xs focus:outline-none focus:border-primary font-mono uppercase"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-700 block">Discount Type *</label>
                  <select
                    name="type"
                    value={couponForm.type}
                    onChange={handleInputChange}
                    className="w-full bg-cream border border-slate-200 rounded p-2.5 text-xs focus:outline-none cursor-pointer text-slate-700"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="flat">Flat Amount (INR)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-700 block">Discount Value *</label>
                  <input
                    type="number"
                    name="value"
                    value={couponForm.value}
                    onChange={handleInputChange}
                    className="w-full bg-cream border border-slate-200 rounded p-2.5 text-xs focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-700 block">Min Order Value *</label>
                  <input
                    type="number"
                    name="minOrderValue"
                    value={couponForm.minOrderValue}
                    onChange={handleInputChange}
                    className="w-full bg-cream border border-slate-200 rounded p-2.5 text-xs focus:outline-none"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-700 block">Usage Limit *</label>
                  <input
                    type="number"
                    name="usageLimit"
                    value={couponForm.usageLimit}
                    onChange={handleInputChange}
                    className="w-full bg-cream border border-slate-200 rounded p-2.5 text-xs focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-700 block">Expiry Date *</label>
                <input
                  type="date"
                  name="expiryDate"
                  value={couponForm.expiryDate}
                  onChange={handleInputChange}
                  className="w-full bg-cream border border-slate-200 rounded p-2.5 text-xs focus:outline-none text-slate-700 cursor-pointer"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full bg-primary hover:bg-primary-light text-cream py-3 rounded text-xs font-semibold tracking-wider uppercase transition-all shadow"
              >
                SAVE COUPON
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
