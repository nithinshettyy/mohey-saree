import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, Heart, ShoppingBag, User, LogOut, Settings, Award } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { db } from "../services/firebase";
import { collection, query, getDocs } from "firebase/firestore";

export default function Header({ onCartToggle }) {
  const { currentUser, isAdmin, logout } = useAuth();
  const { cartItems } = useCart();
  const { wishlistItems } = useWishlist();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  
  const dropdownRef = useRef(null);
  const searchRef = useRef(null);

  // Fetch products for search suggestions
  useEffect(() => {
    const fetchSearchItems = async () => {
      try {
        const snap = await getDocs(collection(db, "products"));
        setAllProducts(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        console.error("Failed to load products for search suggestions:", err);
      }
    };
    fetchSearchItems();
  }, []);

  // Filter suggestions
  useEffect(() => {
    if (searchQuery.trim().length > 1) {
      const q = searchQuery.toLowerCase();
      const filtered = allProducts
        .filter(p => p.name.toLowerCase().includes(q) || p.fabric.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
        .slice(0, 5);
      setSuggestions(filtered);
      setShowSuggestions(true);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  }, [searchQuery, allProducts]);

  // Click outside handlers
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowUserDropdown(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setShowSuggestions(false);
      navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const totalCartQty = cartItems.reduce((acc, curr) => acc + curr.quantity, 0);

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-accent-dark/10 shadow-sm transition-all duration-300">
      {/* Top Banner */}
      <div className="bg-primary text-cream py-1 px-4 text-center text-xs tracking-wider font-light">
        FREE DELIVERY ON ORDERS ABOVE ₹2500 | COD AVAILABLE ACROSS INDIA
      </div>

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        
        {/* Brand Logo */}
        <Link to="/" className="flex flex-col items-start select-none">
          <span className="text-2xl sm:text-3xl font-heading tracking-widest text-primary font-bold">
            MOHEY
          </span>
          <span className="text-[9px] tracking-[0.25em] text-accent font-semibold uppercase -mt-1">
            Kanjivaram & Silks
          </span>
        </Link>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center space-x-8 text-sm tracking-widest font-medium text-slate-700">
          <Link to="/" className="hover:text-primary transition-colors duration-200">HOME</Link>
          <Link to="/shop" className="hover:text-primary transition-colors duration-200">SHOP ALL</Link>
          <Link to="/shop?category=Silk" className="hover:text-primary transition-colors duration-200">SILK</Link>
          <Link to="/shop?category=Georgette" className="hover:text-primary transition-colors duration-200">GEORGETTE</Link>
        </nav>

        {/* Right Controls: Search, Wishlist, Cart, Profile */}
        <div className="flex items-center space-x-4 sm:space-x-6">
          
          {/* Live Search bar */}
          <div ref={searchRef} className="relative hidden sm:block w-48 lg:w-64">
            <form onSubmit={handleSearchSubmit} className="relative">
              <input
                type="text"
                placeholder="Search Sarees..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-cream border border-accent-dark/20 text-xs rounded-full pl-4 pr-10 py-2 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all duration-300"
              />
              <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary">
                <Search size={16} />
              </button>
            </form>

            {/* Suggestions Dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-lg shadow-xl border border-slate-100 overflow-hidden z-50 animate-fade-in">
                <div className="p-2 border-b border-slate-100 text-[10px] text-slate-400 font-semibold tracking-wider uppercase">
                  Suggestions
                </div>
                {suggestions.map(p => (
                  <Link
                    key={p.id}
                    to={`/product/${p.id}`}
                    onClick={() => {
                      setSearchQuery("");
                      setShowSuggestions(false);
                    }}
                    className="flex items-center p-3 hover:bg-cream transition-colors duration-150"
                  >
                    <img src={p.images[0]} alt={p.name} className="w-10 h-12 object-cover rounded border border-slate-100" />
                    <div className="ml-3 overflow-hidden">
                      <p className="text-xs font-semibold text-slate-800 truncate">{p.name}</p>
                      <p className="text-[10px] text-accent font-bold mt-0.5">₹{p.price.toLocaleString("en-IN")}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Wishlist Link */}
          <Link to="/wishlist" className="relative p-1.5 text-slate-700 hover:text-primary transition-colors duration-200">
            <Heart size={22} className="stroke-[1.5]" />
            {wishlistItems.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-accent text-primary text-[10px] font-bold h-4 w-4 rounded-full flex items-center justify-center border border-white shadow-sm">
                {wishlistItems.length}
              </span>
            )}
          </Link>

          {/* Cart Icon Toggle */}
          <button
            onClick={onCartToggle}
            className="relative p-1.5 text-slate-700 hover:text-primary transition-colors duration-200 focus:outline-none"
          >
            <ShoppingBag size={22} className="stroke-[1.5]" />
            {totalCartQty > 0 && (
              <span className="absolute -top-1 -right-1 bg-primary text-cream text-[10px] font-bold h-4 w-4 rounded-full flex items-center justify-center border border-white shadow-sm">
                {totalCartQty}
              </span>
            )}
          </button>

          {/* User Account / Admin Panel Dropdown */}
          <div ref={dropdownRef} className="relative">
            <button
              onClick={() => setShowUserDropdown(!showUserDropdown)}
              className="p-1.5 text-slate-700 hover:text-primary transition-colors duration-200 focus:outline-none flex items-center"
            >
              {currentUser?.photoURL ? (
                <img src={currentUser.photoURL} alt="profile" className="w-6 h-6 rounded-full border border-primary/20 object-cover" />
              ) : (
                <User size={22} className="stroke-[1.5]" />
              )}
            </button>

            {/* Dropdown Menu */}
            {showUserDropdown && (
              <div className="absolute right-0 top-full mt-3 w-56 bg-white rounded-lg shadow-xl border border-slate-100 overflow-hidden z-50 animate-scale-up">
                {currentUser ? (
                  <>
                    <div className="p-4 border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-800 truncate">{currentUser.displayName || "Customer"}</p>
                      <p className="text-[10px] text-slate-400 truncate">{currentUser.email}</p>
                    </div>
                    <div className="p-1.5">
                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => setShowUserDropdown(false)}
                          className="flex items-center w-full px-3 py-2 text-xs font-medium text-primary hover:bg-cream rounded transition-colors duration-150"
                        >
                          <Settings size={14} className="mr-2.5" />
                          Admin Console
                        </Link>
                      )}
                      <Link
                        to="/profile"
                        onClick={() => setShowUserDropdown(false)}
                        className="flex items-center w-full px-3 py-2 text-xs font-medium text-slate-700 hover:bg-cream rounded transition-colors duration-150"
                      >
                        <User size={14} className="mr-2.5" />
                        My Profile
                      </Link>
                      <Link
                        to="/orders"
                        onClick={() => setShowUserDropdown(false)}
                        className="flex items-center w-full px-3 py-2 text-xs font-medium text-slate-700 hover:bg-cream rounded transition-colors duration-150"
                      >
                        <Award size={14} className="mr-2.5" />
                        Order History
                      </Link>
                      <button
                        onClick={() => {
                          setShowUserDropdown(false);
                          handleLogout();
                        }}
                        className="flex items-center w-full px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded transition-colors duration-150 mt-1"
                      >
                        <LogOut size={14} className="mr-2.5" />
                        Logout
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="p-3">
                    <p className="text-xs text-slate-500 mb-3 text-center">Login to your account to track orders and save wishlists</p>
                    <Link
                      to="/login"
                      onClick={() => setShowUserDropdown(false)}
                      className="block w-full text-center bg-primary text-cream py-2 rounded text-xs font-semibold hover:bg-primary-light transition-all duration-200 mb-2"
                    >
                      Login
                    </Link>
                    <Link
                      to="/signup"
                      onClick={() => setShowUserDropdown(false)}
                      className="block w-full text-center border border-primary text-primary py-2 rounded text-xs font-semibold hover:bg-cream transition-all duration-200"
                    >
                      Sign Up
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>

        </div>
      </div>
    </header>
  );
}
