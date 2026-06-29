import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { LogIn, Mail, Lock, ShieldAlert, ArrowRight } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export default function Login() {
  const { login, loginWithGoogle, currentUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Redirect path
  const from = location.state?.from?.pathname || "/";

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) return setError("Please fill in all fields.");

    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      console.error(err);
      if (err.code === "auth/user-not-found" || err.code === "auth/wrong-password") {
        setError("Invalid email or password.");
      } else if (err.code === "auth/invalid-credential") {
        setError("Invalid credentials provided.");
      } else {
        setError("Failed to sign in. Please check your network.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    try {
      await loginWithGoogle();
      navigate(from, { replace: true });
    } catch (err) {
      console.error(err);
      setError("Google sign-in failed. Please try again.");
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white border border-accent/15 rounded-xl shadow-xl overflow-hidden p-8 space-y-6">
        
        {/* Title */}
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold font-heading text-slate-800 tracking-wider">WELCOME BACK</h2>
          <p className="text-xs text-slate-400 font-light">Login to access your orders, wishlist, and profile.</p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-xs flex items-center">
            <ShieldAlert size={16} className="mr-2 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Email form */}
        <form onSubmit={handleEmailLogin} className="space-y-4">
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
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-slate-700 block">Password</label>
              <a href="#" className="text-[10px] text-primary hover:underline font-medium">Forgot Password?</a>
            </div>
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

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary hover:bg-primary-light text-cream py-3 rounded-lg text-xs font-semibold tracking-widest uppercase transition-all shadow shadow-primary/20 flex items-center justify-center"
          >
            {loading ? "Logging in..." : "LOG IN"}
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
          Sign in with Google
        </button>

        {/* Bottom Switch */}
        <p className="text-xs text-center text-slate-500 font-light">
          Don't have an account?{" "}
          <Link to="/signup" className="text-primary font-bold hover:underline">
            Sign Up
          </Link>
        </p>

      </div>
    </div>
  );
}
