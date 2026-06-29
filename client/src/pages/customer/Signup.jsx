import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, Mail, Lock, ShieldAlert, ArrowRight } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export default function Signup() {
  const { signup, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignup = async (e) => {
    e.preventDefault();
    if (!name || !email || !password || !confirmPassword) {
      return setError("Please fill in all fields.");
    }
    if (password !== confirmPassword) {
      return setError("Passwords do not match.");
    }
    if (password.length < 6) {
      return setError("Password must be at least 6 characters.");
    }

    setError("");
    setLoading(true);
    try {
      await signup(email, password, name);
      navigate("/");
    } catch (err) {
      console.error(err);
      if (err.code === "auth/email-already-in-use") {
        setError("This email address is already registered.");
      } else if (err.code === "auth/invalid-email") {
        setError("Invalid email format.");
      } else {
        setError("Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    try {
      await loginWithGoogle();
      navigate("/");
    } catch (err) {
      console.error(err);
      setError("Google signup failed. Please try again.");
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white border border-accent/15 rounded-xl shadow-xl overflow-hidden p-8 space-y-6">
        
        {/* Title */}
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold font-heading text-slate-800 tracking-wider">CREATE AN ACCOUNT</h2>
          <p className="text-xs text-slate-400 font-light">Join Mohey to curate wishlists and track order deliveries.</p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-xs flex items-center">
            <ShieldAlert size={16} className="mr-2 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Signup form */}
        <form onSubmit={handleSignup} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 block">Full Name</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Jane Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-cream border border-slate-200 rounded-lg pl-10 pr-4 py-3 text-xs focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                required
              />
              <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 block">Email Address</label>
            <div className="relative">
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-cream border border-slate-200 rounded-lg pl-10 pr-4 py-3 text-xs focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                required
              />
              <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 block">Password</label>
            <div className="relative">
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-cream border border-slate-200 rounded-lg pl-10 pr-4 py-3 text-xs focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                required
              />
              <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 block">Confirm Password</label>
            <div className="relative">
              <input
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-cream border border-slate-200 rounded-lg pl-10 pr-4 py-3 text-xs focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                required
              />
              <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary hover:bg-primary-light text-cream py-3 rounded-lg text-xs font-semibold tracking-widest uppercase transition-all shadow shadow-primary/20 flex items-center justify-center"
          >
            {loading ? "Signing up..." : "SIGN UP"}
            <ArrowRight size={14} className="ml-2" />
          </button>
        </form>

        {/* Divider */}
        <div className="relative flex items-center justify-center py-2">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200"></div>
          </div>
          <span className="relative px-3 bg-white text-[10px] font-bold text-slate-400 uppercase tracking-widest">OR</span>
        </div>

        {/* Google SSO */}
        <button
          onClick={handleGoogleLogin}
          type="button"
          className="w-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 py-3 rounded-lg text-xs font-semibold tracking-wider transition-all flex items-center justify-center"
        >
          <svg className="w-4 h-4 mr-3" viewBox="0 0 24 24">
            <path
              fill="#EA4335"
              d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.2-5.136 4.2-3.429 0-6.216-2.787-6.216-6.215S10.564 6.17 13.99 6.17c1.558 0 2.973.576 4.07 1.527l2.99-2.99C19.144 2.87 16.793 1.8 13.99 1.8 8.163 1.8 3.428 6.535 3.428 12.36s4.735 10.56 10.563 10.56c5.8 0 10.562-4.76 10.562-10.56 0-.685-.06-1.354-.171-2.006H12.24z"
            />
          </svg>
          Sign up with Google
        </button>

        {/* Bottom Switch */}
        <p className="text-xs text-center text-slate-500 font-light">
          Already have an account?{" "}
          <Link to="/login" className="text-primary font-bold hover:underline">
            Log In
          </Link>
        </p>

      </div>
    </div>
  );
}
