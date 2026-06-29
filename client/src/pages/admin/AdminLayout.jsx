import React, { useState, useEffect } from "react";
import { Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import { LayoutDashboard, ShoppingBag, ShoppingCart, BarChart3, Tag, MessageSquare, Settings, Bell, LogOut, Home, ArrowLeft } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { db } from "../../services/firebase";
import { collection, query, where, orderBy, getDocs, doc, updateDoc } from "firebase/firestore";

export default function AdminLayout() {
  const { currentUser, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [notifications, setNotifications] = useState([]);
  const [showBellDropdown, setShowBellDropdown] = useState(false);

  // Guard routing
  useEffect(() => {
    if (!isAdmin) {
      console.warn("Unauthorized access. Admin role required. Redirecting to home.");
      navigate("/");
    }
  }, [isAdmin, navigate]);

  // Load admin notifications
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const q = query(
          collection(db, "notifications"),
          where("userId", "==", "admin"),
          orderBy("createdAt", "desc")
        );
        const snap = await getDocs(q);
        setNotifications(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (e) {
        console.error("Failed to load admin notifications:", e);
      }
    };
    if (isAdmin) {
      fetchNotifications();
    }
  }, [isAdmin]);

  const handleMarkAsRead = async (notifId) => {
    try {
      await updateDoc(doc(db, "notifications", notifId), { isRead: true });
      setNotifications(prev =>
        prev.map(n => n.id === notifId ? { ...n, isRead: true } : n)
      );
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  if (!isAdmin) return null;

  const menuItems = [
    { name: "Dashboard", path: "/admin", icon: LayoutDashboard },
    { name: "Products", path: "/admin/products", icon: ShoppingBag },
    { name: "Orders", path: "/admin/orders", icon: ShoppingCart },
    { name: "Inventory", path: "/admin/inventory", icon: BarChart3 },
    { name: "Coupons", path: "/admin/coupons", icon: Tag },
    { name: "Reviews", path: "/admin/reviews", icon: MessageSquare },
    { name: "Settings", path: "/admin/settings", icon: Settings }
  ];

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden font-body text-slate-700 text-xs">
      
      {/* 1. ADMIN SIDEBAR SIDE PANEL */}
      <aside className="hidden md:flex flex-col w-64 bg-primary text-cream flex-shrink-0 select-none">
        
        {/* Brand Header */}
        <div className="h-20 flex flex-col justify-center px-6 border-b border-white/10">
          <span className="text-xl font-bold tracking-widest font-heading text-cream uppercase">MOHEY ADMIN</span>
          <span className="text-[9px] tracking-[0.2em] text-accent font-semibold uppercase mt-0.5">Control Center</span>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {menuItems.map(item => {
            const active = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center px-4 py-3 rounded-lg font-medium transition-all ${
                  active
                    ? "bg-accent text-primary shadow"
                    : "hover:bg-white/5 text-cream/80 hover:text-cream"
                }`}
              >
                <Icon size={16} className="mr-3" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer actions */}
        <div className="p-4 border-t border-white/10 space-y-2">
          <Link
            to="/"
            className="flex items-center w-full px-4 py-2 rounded text-cream/70 hover:bg-white/5 hover:text-cream transition-colors"
          >
            <Home size={14} className="mr-3" /> Back to Store
          </Link>
          
          <button
            onClick={handleLogout}
            className="flex items-center w-full px-4 py-2 rounded text-red-300 hover:bg-red-950/20 hover:text-red-200 transition-colors"
          >
            <LogOut size={14} className="mr-3" /> Logout Admin
          </button>
        </div>

      </aside>

      {/* 2. MAIN APP VIEW CONTAINER */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        
        {/* Top Navbar */}
        <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-6 flex-shrink-0">
          
          {/* Welcome Info */}
          <div>
            <span className="text-xs font-semibold text-slate-500">Welcome back,</span>
            <h2 className="text-sm font-bold text-slate-800 uppercase mt-0.5">{currentUser?.displayName || "Administrator"}</h2>
          </div>

          {/* Controls: Notifications */}
          <div className="flex items-center space-x-6">
            
            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => setShowBellDropdown(!showBellDropdown)}
                className="p-1.5 text-slate-400 hover:text-primary transition-colors relative focus:outline-none"
              >
                <Bell size={20} className="stroke-[1.5]" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 bg-red-500 text-cream text-[9px] font-bold h-4 w-4 rounded-full flex items-center justify-center border border-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notifications Dropdown */}
              {showBellDropdown && (
                <div className="absolute right-0 top-full mt-3 w-80 bg-white border border-slate-100 rounded-lg shadow-xl overflow-hidden z-50 animate-scale-up">
                  <div className="px-4 py-3 bg-cream border-b border-slate-200 flex justify-between items-center">
                    <span className="text-[10px] font-bold tracking-wider uppercase text-slate-700">Notifications ({unreadCount} unread)</span>
                    <button
                      onClick={() => setNotifications(prev => prev.map(n => ({ ...n, isRead: true })))}
                      className="text-[9px] font-bold text-primary uppercase hover:underline"
                    >
                      Clear All
                    </button>
                  </div>
                  
                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="text-[11px] text-slate-400 font-light italic text-center py-6">No notifications received.</p>
                    ) : (
                      notifications.map(notif => (
                        <div
                          key={notif.id}
                          onClick={() => handleMarkAsRead(notif.id)}
                          className={`p-3 text-left transition-colors cursor-pointer ${
                            notif.isRead ? "bg-white hover:bg-slate-50" : "bg-primary/5 hover:bg-primary/10"
                          }`}
                        >
                          <p className="text-xs font-semibold text-slate-800">{notif.title}</p>
                          <p className="text-[10px] text-slate-500 font-light mt-0.5">{notif.message}</p>
                          <span className="text-[8px] text-slate-400 mt-1 block">
                            {notif.createdAt?.seconds ? new Date(notif.createdAt.seconds * 1000).toLocaleString() : new Date(notif.createdAt).toLocaleString()}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile thumbnail */}
            <div className="flex items-center space-x-2">
              <img
                src={currentUser?.photoURL || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&q=80"}
                alt="admin profile"
                className="w-8 h-8 rounded-full border border-primary/10 object-cover"
              />
            </div>

          </div>

        </header>

        {/* Content Viewer */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50">
          <Outlet />
        </main>

      </div>
    </div>
  );
}
