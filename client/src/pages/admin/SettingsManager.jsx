import React, { useState, useEffect } from "react";
import { Save, Info, CheckCircle2, Loader2, Link2, DollarSign } from "lucide-react";
import { db } from "../../services/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";

export default function SettingsManager() {
  const [storeName, setStoreName] = useState("Mohey");
  const [storeLogo, setStoreLogo] = useState("");
  const [contactEmail, setContactEmail] = useState("support@mohey.com");
  const [whatsAppNumber, setWhatsAppNumber] = useState("+919876543210");
  const [facebook, setFacebook] = useState("");
  const [instagram, setInstagram] = useState("");
  const [twitter, setTwitter] = useState("");
  const [returnPolicy, setReturnPolicy] = useState("");
  
  // Delivery rule limits
  const [freeAbove, setFreeAbove] = useState(2500);
  const [flatRate, setFlatRate] = useState(150);
  const [gstPercentage, setGstPercentage] = useState(5);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    const fetchSettings = async () => {
      setLoading(true);
      try {
        const docRef = doc(db, "settings", "global");
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setStoreName(data.storeName || "Mohey");
          setStoreLogo(data.storeLogo || "");
          setContactEmail(data.contactEmail || "support@mohey.com");
          setWhatsAppNumber(data.whatsAppNumber || "+919876543210");
          setFacebook(data.socialLinks?.facebook || "");
          setInstagram(data.socialLinks?.instagram || "");
          setTwitter(data.socialLinks?.twitter || "");
          setReturnPolicy(data.returnPolicy || "");
          setFreeAbove(data.deliveryCharges?.freeAbove || 2500);
          setFlatRate(data.deliveryCharges?.flatRate || 150);
          setGstPercentage(data.gstPercentage || 5);
        }
      } catch (err) {
        console.error("Failed loading settings:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg("");

    try {
      const updateData = {
        storeName,
        storeLogo,
        contactEmail,
        whatsAppNumber,
        socialLinks: { facebook, instagram, twitter },
        returnPolicy,
        deliveryCharges: {
          freeAbove: parseFloat(freeAbove),
          flatRate: parseFloat(flatRate)
        },
        gstPercentage: parseFloat(gstPercentage),
        updatedAt: new Date()
      };

      // Call API or write direct fallback
      const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000";
      let success = false;
      try {
        const response = await fetch(`${apiBase}/api/settings`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updateData)
        });
        if (response.ok) success = true;
      } catch (err) {
        console.warn("Express settings update endpoint offline. Direct writing settings to Firestore.");
        await setDoc(doc(db, "settings", "global"), updateData, { merge: true });
        success = true;
      }

      if (success) {
        setSuccessMsg("Global store settings updated successfully.");
        setTimeout(() => setSuccessMsg(""), 4000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[40vh] items-center justify-center">
        <Loader2 className="animate-spin text-primary mr-2" size={20} />
        <span className="text-xs text-slate-500 font-semibold tracking-wider">Loading configurations profile...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-xl sm:text-2xl font-bold font-heading text-slate-800 tracking-wider">STORE SETTINGS</h1>
        <p className="text-xs text-slate-400 mt-0.5">Manage store profiles, shipping charge variables, and tax setups</p>
      </div>

      <form onSubmit={handleSaveSettings} className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Left Side: General Profile Info */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2.5">
            Store Profile
          </h3>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase">Brand Name *</label>
            <input
              type="text"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase">Store Logo Image Url</label>
            <input
              type="text"
              value={storeLogo}
              onChange={(e) => setStoreLogo(e.target.value)}
              placeholder="https://example.com/logo.png"
              className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase">WhatsApp Number *</label>
              <input
                type="text"
                value={whatsAppNumber}
                onChange={(e) => setWhatsAppNumber(e.target.value)}
                placeholder="+919876543210"
                className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none"
                required
              />
            </div>
            
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase">Support Email *</label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="support@mohey.com"
                className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none"
                required
              />
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-slate-100">
            <label className="text-[10px] font-bold text-slate-500 uppercase block flex items-center">
              <Link2 size={13} className="mr-1 text-primary/70" /> Social Handles URLs
            </label>
            <div className="grid grid-cols-3 gap-3.5">
              <input
                type="text"
                value={facebook}
                onChange={(e) => setFacebook(e.target.value)}
                placeholder="Facebook URL"
                className="bg-cream border border-slate-200 rounded p-2 text-[10.5px] focus:outline-none"
              />
              <input
                type="text"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="Instagram URL"
                className="bg-cream border border-slate-200 rounded p-2 text-[10.5px] focus:outline-none"
              />
              <input
                type="text"
                value={twitter}
                onChange={(e) => setTwitter(e.target.value)}
                placeholder="Twitter URL"
                className="bg-cream border border-slate-200 rounded p-2 text-[10.5px] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Right Side: Financial rules & policy */}
        <div className="space-y-6">
          
          {/* Rules: Delivery Fees & Tax percentage */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2.5">
              Fees & Taxes
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Free Delivery Above (INR)</label>
                <input
                  type="number"
                  value={freeAbove}
                  onChange={(e) => setFreeAbove(e.target.value)}
                  className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Flat Delivery Rate below threshold</label>
                <input
                  type="number"
                  value={flatRate}
                  onChange={(e) => setFlatRate(e.target.value)}
                  className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase">Standard GST Percentage (%) *</label>
              <input
                type="number"
                value={gstPercentage}
                onChange={(e) => setGstPercentage(e.target.value)}
                className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none animate-pulse"
                required
              />
            </div>
          </div>

          {/* Return Policy Policy */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2.5">
              Return Policy guidelines
            </h3>
            <textarea
              rows="4"
              value={returnPolicy}
              onChange={(e) => setReturnPolicy(e.target.value)}
              placeholder="Write the policy text displayed to customer details..."
              className="w-full bg-cream border border-slate-200 rounded p-3 text-xs focus:outline-none"
            />
          </div>

          {/* Submit Panel */}
          <div className="flex items-center justify-between">
            {successMsg ? (
              <span className="text-xs text-emerald-600 font-semibold flex items-center">
                <CheckCircle2 size={15} className="mr-1.5" /> {successMsg}
              </span>
            ) : (
              <span className="text-[10.5px] text-slate-400 font-light flex items-center">
                <Info size={13} className="mr-1.5" /> Adjustments apply immediately on the frontend
              </span>
            )}
            
            <button
              type="submit"
              disabled={saving}
              className="bg-primary hover:bg-primary-light text-cream px-8 py-3 rounded-lg text-xs font-semibold tracking-wider uppercase transition-all shadow flex items-center justify-center"
            >
              {saving ? (
                <>
                  <Loader2 className="animate-spin text-cream mr-2" size={14} />
                  SAVING...
                </>
              ) : (
                <>
                  <Save size={14} className="mr-2" />
                  Save Settings
                </>
              )}
            </button>
          </div>

        </div>

      </form>
    </div>
  );
}
