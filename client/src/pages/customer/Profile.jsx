import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { db } from "../../services/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { updateProfile } from "firebase/auth";
import { User, Mail, Phone, Lock, CheckCircle, AlertTriangle } from "lucide-react";

export default function Profile() {
  const { currentUser, changePassword } = useAuth();

  // Profile fields state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  // Password fields state
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // UI Messages
  const [profileSuccess, setProfileSuccess] = useState("");
  const [profileError, setProfileError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loadingPassword, setLoadingPassword] = useState(false);

  // Load user data on mount
  useEffect(() => {
    if (currentUser) {
      setName(currentUser.displayName || "");
      setEmail(currentUser.email || "");
      
      const fetchPhoneData = async () => {
        try {
          const docRef = doc(db, "customers", currentUser.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setPhone(docSnap.data().phone || "");
          }
        } catch (e) {
          console.error("Failed loading phone number:", e);
        }
      };
      fetchPhoneData();
    }
  }, [currentUser]);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setProfileError("Name cannot be empty.");

    setProfileError("");
    setProfileSuccess("");
    setLoadingProfile(true);

    try {
      // 1. Update Firebase Auth displayName
      await updateProfile(currentUser, { displayName: name });

      // 2. Update Firestore doc matching UID
      const docRef = doc(db, "customers", currentUser.uid);
      await setDoc(docRef, {
        name,
        phone,
        updatedAt: new Date()
      }, { merge: true });

      setProfileSuccess("Profile details updated successfully.");
      setTimeout(() => setProfileSuccess(""), 4000);
    } catch (err) {
      console.error(err);
      setProfileError("Failed to update profile. Please try again.");
    } finally {
      setLoadingProfile(false);
    }
  };

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    if (!newPassword || !confirmPassword) return setPasswordError("Please fill in all password fields.");
    if (newPassword !== confirmPassword) return setPasswordError("Passwords do not match.");
    if (newPassword.length < 6) return setPasswordError("Password must be at least 6 characters.");

    setPasswordError("");
    setPasswordSuccess("");
    setLoadingPassword(true);

    try {
      await changePassword(newPassword);
      setPasswordSuccess("Password updated successfully.");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPasswordSuccess(""), 4000);
    } catch (err) {
      console.error(err);
      if (err.code === "auth/requires-recent-login") {
        setPasswordError("This operation is sensitive and requires recent authentication. Please log out and log back in, then try again.");
      } else {
        setPasswordError("Failed to update password.");
      }
    } finally {
      setLoadingPassword(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="border-b border-slate-200 pb-5 mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold font-heading text-slate-800 tracking-wider">MY PROFILE</h1>
        <p className="text-xs text-slate-400 mt-1 font-light">Manage your contact details and account security settings</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        
        {/* Left Side: General Profile Form */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-6">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center border-b border-slate-100 pb-3">
            <User size={16} className="text-primary mr-2" /> Personal Details
          </h2>

          <form onSubmit={handleProfileUpdate} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 block">Full Name</label>
              <div className="relative">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-cream border border-slate-200 rounded-lg pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:border-primary"
                  required
                />
                <User size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 block">Email Address (Non-editable)</label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  className="w-full bg-slate-100 border border-slate-200 rounded-lg pl-10 pr-4 py-2.5 text-xs text-slate-400 cursor-not-allowed"
                  disabled
                />
                <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 block">Phone Number</label>
              <div className="relative">
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full bg-cream border border-slate-200 rounded-lg pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:border-primary"
                />
                <Phone size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            {profileError && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-xs flex items-center">
                <AlertTriangle size={14} className="mr-2" />
                {profileError}
              </div>
            )}

            {profileSuccess && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 p-3 rounded-lg text-xs flex items-center">
                <CheckCircle size={14} className="mr-2" />
                {profileSuccess}
              </div>
            )}

            <button
              type="submit"
              disabled={loadingProfile}
              className="bg-primary hover:bg-primary-light text-cream px-6 py-2.5 rounded text-xs font-semibold tracking-wider uppercase transition-all"
            >
              {loadingProfile ? "Saving..." : "Save Details"}
            </button>
          </form>
        </div>

        {/* Right Side: Change Password Form */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-6">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center border-b border-slate-100 pb-3">
            <Lock size={16} className="text-primary mr-2" /> Change Password
          </h2>

          <form onSubmit={handlePasswordUpdate} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 block">New Password</label>
              <div className="relative">
                <input
                  type="password"
                  placeholder="At least 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-cream border border-slate-200 rounded-lg pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:border-primary"
                  required
                />
                <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 block">Confirm New Password</label>
              <div className="relative">
                <input
                  type="password"
                  placeholder="Repeat new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-cream border border-slate-200 rounded-lg pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:border-primary"
                  required
                />
                <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            {passwordError && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-xs flex items-center">
                <AlertTriangle size={14} className="mr-2" />
                {passwordError}
              </div>
            )}

            {passwordSuccess && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 p-3 rounded-lg text-xs flex items-center">
                <CheckCircle size={14} className="mr-2" />
                {passwordSuccess}
              </div>
            )}

            <button
              type="submit"
              disabled={loadingPassword}
              className="bg-primary hover:bg-primary-light text-cream px-6 py-2.5 rounded text-xs font-semibold tracking-wider uppercase transition-all"
            >
              {loadingPassword ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}
