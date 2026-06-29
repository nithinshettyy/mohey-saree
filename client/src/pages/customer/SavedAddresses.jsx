import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { db } from "../../services/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { MapPin, Plus, Trash2, Edit3, Check, Star, X } from "lucide-react";

const INDIAN_STATES = [
  "Andhra Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", 
  "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", 
  "Maharashtra", "Odisha", "Punjab", "Rajasthan", "Tamil Nadu", "Telangana", 
  "Uttar Pradesh", "Uttarakhand", "West Bengal", "Delhi"
];

export default function SavedAddresses() {
  const { currentUser } = useAuth();
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal / Form state
  const [isOpen, setIsOpen] = useState(false);
  const [editIndex, setEditIndex] = useState(-1); // -1 for new address
  const [addressForm, setAddressForm] = useState({
    name: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "Karnataka",
    postalCode: "",
    country: "India",
    isDefault: false
  });

  // Load addresses on mount
  useEffect(() => {
    const fetchAddresses = async () => {
      if (currentUser) {
        setLoading(true);
        try {
          const docRef = doc(db, "customers", currentUser.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists() && docSnap.data().addresses) {
            setAddresses(docSnap.data().addresses);
          }
        } catch (e) {
          console.error("Failed to load customer addresses:", e);
        } finally {
          setLoading(false);
        }
      }
    };
    fetchAddresses();
  }, [currentUser]);

  // Sync back to Firestore
  const syncAddressesToFirestore = async (updatedList) => {
    if (currentUser) {
      try {
        const docRef = doc(db, "customers", currentUser.uid);
        await setDoc(docRef, { addresses: updatedList }, { merge: true });
        setAddresses(updatedList);
      } catch (err) {
        console.error("Failed saving addresses to DB:", err);
      }
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setAddressForm(prev => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value
    }));
  };

  const openFormForNew = () => {
    setEditIndex(-1);
    setAddressForm({
      name: "",
      phone: "",
      addressLine1: "",
      addressLine2: "",
      city: "",
      state: "Karnataka",
      postalCode: "",
      country: "India",
      isDefault: false
    });
    setIsOpen(true);
  };

  const openFormForEdit = (idx) => {
    setEditIndex(idx);
    setAddressForm({ ...addresses[idx] });
    setIsOpen(true);
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    let updatedList = [...addresses];

    // If marked default, remove default from other entries
    if (addressForm.isDefault) {
      updatedList = updatedList.map(a => ({ ...a, isDefault: false }));
    }

    if (editIndex === -1) {
      // Create new
      // If this is the very first address, default it automatically
      const isFirst = updatedList.length === 0;
      updatedList.push({ ...addressForm, isDefault: isFirst ? true : addressForm.isDefault });
    } else {
      // Edit existing
      updatedList[editIndex] = addressForm;
    }

    await syncAddressesToFirestore(updatedList);
    setIsOpen(false);
  };

  const handleDeleteAddress = async (idx) => {
    if (window.confirm("Are you sure you want to delete this address?")) {
      const isDeletedDefault = addresses[idx].isDefault;
      let updatedList = addresses.filter((_, i) => i !== idx);

      // If we deleted the default, set first remaining as default
      if (isDeletedDefault && updatedList.length > 0) {
        updatedList[0].isDefault = true;
      }

      await syncAddressesToFirestore(updatedList);
    }
  };

  const handleSetDefault = async (idx) => {
    const updatedList = addresses.map((addr, i) => ({
      ...addr,
      isDefault: i === idx
    }));
    await syncAddressesToFirestore(updatedList);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      
      {/* Page Header */}
      <div className="flex justify-between items-center border-b border-slate-200 pb-5 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-heading text-slate-800 tracking-wider">SAVED ADDRESSES</h1>
          <p className="text-xs text-slate-400 mt-1 font-light font-sans">Manage your delivery locations</p>
        </div>
        <button
          onClick={openFormForNew}
          className="bg-primary hover:bg-primary-light text-cream px-4 py-2 text-xs font-semibold rounded flex items-center transition-all shadow"
        >
          <Plus size={14} className="mr-1.5" /> ADD NEW
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-44 bg-slate-100 rounded-xl" />
          ))}
        </div>
      ) : addresses.length === 0 ? (
        <div className="text-center py-20 bg-white border border-slate-100 rounded-xl shadow-sm">
          <MapPin size={48} className="mx-auto text-slate-200 stroke-[1] mb-4" />
          <h3 className="text-sm font-semibold text-slate-700 tracking-wider uppercase">No Saved Addresses</h3>
          <p className="text-xs text-slate-400 max-w-xs mx-auto mt-2">You haven't added any shipping addresses yet. Add one to speed up checkout.</p>
          <button
            onClick={openFormForNew}
            className="mt-6 bg-primary text-cream px-6 py-2.5 rounded text-xs font-semibold hover:bg-primary-light transition-all"
          >
            Add Address Now
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {addresses.map((addr, idx) => (
            <div
              key={idx}
              className={`bg-white border rounded-xl p-5 shadow-sm space-y-4 flex flex-col justify-between transition-all ${
                addr.isDefault ? "border-primary ring-1 ring-primary/45" : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="space-y-2">
                <div className="flex justify-between items-start">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">{addr.name}</h4>
                  {addr.isDefault ? (
                    <span className="bg-primary/10 text-primary border border-primary/20 text-[9px] font-bold px-2 py-0.5 rounded uppercase">
                      Default
                    </span>
                  ) : (
                    <button
                      onClick={() => handleSetDefault(idx)}
                      className="text-[9px] text-slate-400 hover:text-slate-600 font-bold uppercase tracking-wider flex items-center hover:underline"
                    >
                      Set Default
                    </button>
                  )}
                </div>

                <div className="text-xs text-slate-500 font-light space-y-0.5 leading-relaxed">
                  <p>{addr.addressLine1}</p>
                  {addr.addressLine2 && <p>{addr.addressLine2}</p>}
                  <p>{addr.city}, {addr.state} - {addr.postalCode}</p>
                  <p className="text-slate-700 font-medium pt-1.5">Phone: {addr.phone}</p>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center space-x-3.5 border-t border-slate-100 pt-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                <button
                  onClick={() => openFormForEdit(idx)}
                  className="hover:text-primary flex items-center transition-colors"
                >
                  <Edit3 size={11} className="mr-1" /> Edit
                </button>
                
                <button
                  onClick={() => handleDeleteAddress(idx)}
                  className="hover:text-red-500 flex items-center transition-colors"
                >
                  <Trash2 size={11} className="mr-1" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ========================================================
          ADD/EDIT ADDRESS DIALOG MODAL
         ======================================================== */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px]" onClick={() => setIsOpen(false)} />
          <div className="bg-white rounded-xl shadow-2xl border border-slate-100 max-w-md w-full p-6 z-10 animate-scale-up">
            
            <div className="flex justify-between items-center mb-5 border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-800 tracking-wider uppercase">
                {editIndex === -1 ? "Add Shipping Address" : "Edit Shipping Address"}
              </h3>
              <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-slate-600 focus:outline-none">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveAddress} className="space-y-4">
              <div className="grid grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-700 block">Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={addressForm.name}
                    onChange={handleInputChange}
                    className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none focus:border-primary"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-700 block">Phone *</label>
                  <input
                    type="text"
                    name="phone"
                    value={addressForm.phone}
                    onChange={handleInputChange}
                    className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none focus:border-primary"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-700 block">Address Line 1 *</label>
                <input
                  type="text"
                  name="addressLine1"
                  value={addressForm.addressLine1}
                  onChange={handleInputChange}
                  className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none focus:border-primary"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-700 block">Address Line 2 (Optional)</label>
                <input
                  type="text"
                  name="addressLine2"
                  value={addressForm.addressLine2}
                  onChange={handleInputChange}
                  className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-700 block">City *</label>
                  <input
                    type="text"
                    name="city"
                    value={addressForm.city}
                    onChange={handleInputChange}
                    className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none focus:border-primary"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-700 block">State *</label>
                  <select
                    name="state"
                    value={addressForm.state}
                    onChange={handleInputChange}
                    className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none focus:border-primary cursor-pointer text-slate-700"
                  >
                    {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-700 block">Pin Code *</label>
                  <input
                    type="text"
                    name="postalCode"
                    value={addressForm.postalCode}
                    onChange={handleInputChange}
                    className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none focus:border-primary"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-700 block">Country</label>
                  <input
                    type="text"
                    name="country"
                    value={addressForm.country}
                    className="w-full bg-slate-100 border border-slate-200 rounded p-2 text-xs text-slate-500"
                    disabled
                  />
                </div>
              </div>

              <div className="pt-2">
                <label className="flex items-center text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    name="isDefault"
                    checked={addressForm.isDefault}
                    onChange={handleInputChange}
                    className="h-3.5 w-3.5 rounded text-primary focus:ring-primary mr-2"
                  />
                  Set as default shipping address
                </label>
              </div>

              <button
                type="submit"
                className="w-full bg-primary hover:bg-primary-light text-cream py-3 rounded text-xs font-semibold tracking-wider uppercase transition-all shadow"
              >
                SAVE ADDRESS
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
