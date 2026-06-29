import React, { useState, useEffect } from "react";
import { Search, Loader2, AlertCircle, Plus, Eye, History, X } from "lucide-react";
import { db } from "../../services/firebase";
import { collection, getDocs, doc, setDoc, addDoc, query, where, orderBy, getDoc } from "firebase/firestore";

export default function InventoryManager() {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Adjustment Modal states
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedColorSize, setSelectedColorSize] = useState("");
  const [adjustmentQty, setAdjustmentQty] = useState(1);
  const [adjustmentReason, setAdjustmentReason] = useState("Restock");
  const [savingAdjustment, setSavingAdjustment] = useState(false);

  // History Log Modal states
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [historyLogs, setHistoryLogs] = useState([]);
  const [historyProductName, setHistoryProductName] = useState("");
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Load products
  const loadInventory = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, "products"));
      setProducts(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInventory();
  }, []);

  // Filter products by search
  useEffect(() => {
    let result = [...products];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.fabric.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    }
    setFilteredProducts(result);
  }, [products, searchQuery]);

  const handleOpenAdjust = (prod) => {
    setSelectedProduct(prod);
    const keys = Object.keys(prod.stock || {});
    setSelectedColorSize(keys[0] || "");
    setAdjustmentQty(5);
    setAdjustmentReason("Restock");
    setIsAdjustOpen(true);
  };

  const handleSaveAdjustment = async (e) => {
    e.preventDefault();
    if (!selectedProduct || !selectedColorSize) return;

    setSavingAdjustment(true);
    try {
      const pRef = doc(db, "products", selectedProduct.id);
      const newStockMap = { ...selectedProduct.stock };
      const currentVal = newStockMap[selectedColorSize] || 0;
      
      // Update quantity
      const changeQty = parseInt(adjustmentQty) || 0;
      const newVal = Math.max(0, currentVal + changeQty);
      newStockMap[selectedColorSize] = newVal;

      // Sum new total stock
      const newTotalStock = Object.values(newStockMap).reduce((acc, curr) => acc + curr, 0);

      // Save updated product stock to Firestore
      await setDoc(pRef, {
        stock: newStockMap,
        totalStock: newTotalStock
      }, { merge: true });

      // Save log to inventoryLogs collection
      const logId = "LOG-" + Math.floor(100000 + Math.random() * 900000);
      await setDoc(doc(db, "inventoryLogs", logId), {
        id: logId,
        productId: selectedProduct.id,
        productName: selectedProduct.name,
        changeType: changeQty >= 0 ? "Restock" : "Manual Adjustment",
        quantityChanged: changeQty,
        newStock: newTotalStock,
        reason: `${adjustmentReason} (${selectedColorSize})`,
        createdAt: new Date()
      });

      // Notify admin if restocked
      await addDoc(collection(db, "notifications"), {
        userId: "admin",
        title: "Stock Adjusted",
        message: `Inventory for ${selectedProduct.name} (${selectedColorSize}) was adjusted by ${changeQty} units.`,
        type: "Stock",
        isRead: false,
        createdAt: new Date()
      });

      loadInventory();
      setIsAdjustOpen(false);
    } catch (err) {
      console.error(err);
      alert("Adjustment failed.");
    } finally {
      setSavingAdjustment(false);
    }
  };

  const handleOpenHistory = async (prod) => {
    setHistoryProductName(prod.name);
    setHistoryLogs([]);
    setIsHistoryOpen(true);
    setLoadingHistory(true);

    try {
      // Query inventory logs for selected product
      const q = query(
        collection(db, "inventoryLogs"),
        where("productId", "==", prod.id),
        orderBy("createdAt", "desc")
      );
      const snap = await getDocs(q);
      setHistoryLogs(snap.docs.map(doc => doc.data()));
    } catch (e) {
      console.warn("Failed fetching logs sorted. Retrying without order query fallback.");
      try {
        const fallbackQ = query(collection(db, "inventoryLogs"), where("productId", "==", prod.id));
        const snap = await getDocs(fallbackQ);
        setHistoryLogs(snap.docs.map(doc => doc.data()).sort((a, b) => b.createdAt.seconds - a.createdAt.seconds));
      } catch (e2) {
        console.error("Logs failed completely:", e2);
      }
    } finally {
      setLoadingHistory(false);
    }
  };

  const getStockStatusBadge = (totalStock) => {
    if (totalStock === 0) {
      return (
        <span className="bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded text-[9px] font-bold uppercase">
          Out Of Stock
        </span>
      );
    }
    if (totalStock < 5) {
      return (
        <span className="bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded text-[9px] font-bold uppercase animate-pulse">
          Low Stock
        </span>
      );
    }
    return (
      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded text-[9px] font-bold uppercase">
        OK
      </span>
    );
  };

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-xl sm:text-2xl font-bold font-heading text-slate-800 tracking-wider">INVENTORY MANAGER</h1>
        <p className="text-xs text-slate-400 mt-0.5">Track saree warehouse stock units, sold logs, and restocks</p>
      </div>

      {/* Search Filter */}
      <div className="relative max-w-md">
        <input
          type="text"
          placeholder="Search by product name..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-white border border-slate-200 rounded-lg pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:border-primary shadow-sm"
        />
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
      </div>

      {/* Inventory table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm animate-fade-in">
        {loading ? (
          <div className="flex h-[35vh] items-center justify-center">
            <Loader2 className="animate-spin text-primary mr-2" size={20} />
            <span className="text-xs text-slate-500 font-semibold tracking-wider">Loading stock details...</span>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-16 text-xs text-slate-400 font-light italic">No items found matching the search criteria.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-cream border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="p-4 w-16">Image</th>
                  <th className="p-4">Name</th>
                  <th className="p-4 text-center">Remaining Stock</th>
                  <th className="p-4 text-center">Sold Units</th>
                  <th className="p-4">Threshold status</th>
                  <th className="p-4 w-32 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-light text-slate-600">
                {filteredProducts.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50/50">
                    <td className="p-4">
                      <img src={p.images[0]} alt={p.name} className="w-10 h-13 object-cover rounded border border-slate-200 bg-slate-50" />
                    </td>
                    <td className="p-4 font-semibold text-slate-800">{p.name}</td>
                    <td className="p-4 text-center font-mono font-bold">{p.totalStock}</td>
                    <td className="p-4 text-center font-mono">{p.soldCount || 0}</td>
                    <td className="p-4">{getStockStatusBadge(p.totalStock)}</td>
                    <td className="p-4">
                      <div className="flex items-center justify-center space-x-3.5">
                        <button
                          onClick={() => handleOpenAdjust(p)}
                          className="border border-slate-200 hover:bg-slate-50 text-slate-700 px-2.5 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider flex items-center"
                          title="Adjust Stock"
                        >
                          <Plus size={11} className="mr-1" /> Adjust
                        </button>
                        
                        <button
                          onClick={() => handleOpenHistory(p)}
                          className="text-slate-400 hover:text-primary transition-colors"
                          title="History Log"
                        >
                          <History size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================
          MANUAL STOCK ADJUSTMENT MODAL
         ======================================================== */}
      {isAdjustOpen && selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px]" onClick={() => setIsAdjustOpen(false)} />
          <div className="bg-white rounded-xl shadow-2xl border border-slate-100 max-w-md w-full p-6 z-10 animate-scale-up">
            
            <div className="flex justify-between items-center mb-5 border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-800 tracking-wider uppercase">
                Adjust Saree Stock
              </h3>
              <button onClick={() => setIsAdjustOpen(false)} className="text-slate-400 hover:text-slate-600 focus:outline-none">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveAdjustment} className="space-y-4">
              <p className="text-[11px] text-slate-500 font-light leading-relaxed">
                Manually add or deduct stock for <strong>{selectedProduct.name}</strong>. Input a negative number to deduct.
              </p>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-700 block">Select Variant Option *</label>
                <select
                  value={selectedColorSize}
                  onChange={(e) => setSelectedColorSize(e.target.value)}
                  className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none cursor-pointer text-slate-700"
                >
                  {Object.keys(selectedProduct.stock || {}).map(k => (
                    <option key={k} value={k}>{k} (Current: {selectedProduct.stock[k]} units)</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-700 block">Quantity Change (+/-) *</label>
                <input
                  type="number"
                  value={adjustmentQty}
                  onChange={(e) => setAdjustmentQty(e.target.value)}
                  placeholder="e.g. 5 or -2"
                  className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-700 block">Adjustment Reason *</label>
                <input
                  type="text"
                  value={adjustmentReason}
                  onChange={(e) => setAdjustmentReason(e.target.value)}
                  placeholder="e.g. Restock shipment / Return / Correction"
                  className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={savingAdjustment}
                className="w-full bg-primary hover:bg-primary-light text-cream py-3 rounded text-xs font-semibold tracking-wider uppercase transition-all shadow flex items-center justify-center"
              >
                {savingAdjustment ? "SAVING..." : "SAVE ADJUSTMENT"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          INVENTORY LOG HISTORY MODAL
         ======================================================== */}
      {isHistoryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px]" onClick={() => setIsHistoryOpen(false)} />
          <div className="bg-white rounded-xl shadow-2xl border border-slate-100 max-w-lg w-full p-6 z-10 flex flex-col max-h-[80vh] animate-scale-up">
            
            <div className="flex justify-between items-center mb-5 border-b border-slate-100 pb-3 flex-shrink-0">
              <h3 className="text-sm font-bold text-slate-800 tracking-wider uppercase truncate max-w-[80%]">
                Stock Logs: {historyProductName}
              </h3>
              <button onClick={() => setIsHistoryOpen(false)} className="text-slate-400 hover:text-slate-600 focus:outline-none">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {loadingHistory ? (
                <div className="flex py-10 items-center justify-center">
                  <Loader2 className="animate-spin text-primary mr-2" size={16} />
                  <span className="text-xs text-slate-400">Fetching logs...</span>
                </div>
              ) : historyLogs.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-400 italic">No inventory change history logged for this product.</div>
              ) : (
                <div className="space-y-3">
                  {historyLogs.map(log => {
                    const logDate = log.createdAt?.seconds 
                      ? new Date(log.createdAt.seconds * 1000) 
                      : new Date(log.createdAt);
                    return (
                      <div key={log.id} className="p-3 bg-slate-50 border border-slate-100 rounded-lg flex justify-between items-start text-xs font-light">
                        <div className="space-y-1">
                          <p className="font-bold text-slate-800 uppercase tracking-wide text-[9px]">{log.changeType}</p>
                          <p className="text-slate-500 mt-0.5">Detail: {log.reason}</p>
                          <span className="text-[9px] text-slate-400 block">{logDate.toLocaleString()}</span>
                        </div>
                        <div className="text-right">
                          <span className={`font-mono font-bold text-sm ${log.quantityChanged >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                            {log.quantityChanged >= 0 ? `+${log.quantityChanged}` : log.quantityChanged}
                          </span>
                          <p className="text-[9px] text-slate-400 mt-0.5">New Total: {log.newStock} units</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
