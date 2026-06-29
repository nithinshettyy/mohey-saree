import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, Phone, MapPin, Send } from "lucide-react";

export default function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail("");
      setTimeout(() => setSubscribed(false), 4000);
    }
  };

  return (
    <footer className="bg-primary-dark text-cream border-t border-accent/20 pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
        
        {/* Brand Summary */}
        <div className="space-y-4">
          <h3 className="text-2xl font-heading tracking-widest text-accent font-bold">MOHEY</h3>
          <p className="text-xs text-cream/70 leading-relaxed font-light">
            Bringing you the finest weaves from the heart of India. Mohey is dedicated to preserving the heritage of Kanjivaram, Banarasi, Chanderi, and pure silk sarees.
          </p>
          <div className="flex items-center space-x-4 pt-2">
            <a href="#" className="text-cream/70 hover:text-accent transition-colors">IG</a>
            <a href="#" className="text-cream/70 hover:text-accent transition-colors">TW</a>
          </div>
        </div>

        {/* Shop Links */}
        <div>
          <h4 className="text-sm font-semibold tracking-widest text-accent mb-6 uppercase">SHOP</h4>
          <ul className="space-y-3.5 text-xs text-cream/70 font-light">
            <li><Link to="/shop?category=Silk" className="hover:text-accent transition-colors">Pure Silk Sarees</Link></li>
            <li><Link to="/shop?category=Cotton" className="hover:text-accent transition-colors">Cotton & Linen Weaves</Link></li>
            <li><Link to="/shop?category=Georgette" className="hover:text-accent transition-colors">Designer Georgettes</Link></li>
            <li><Link to="/shop?fabric=Banarasi" className="hover:text-accent transition-colors">Banarasi Brocades</Link></li>
            <li><Link to="/shop" className="hover:text-accent transition-colors">New Arrivals</Link></li>
          </ul>
        </div>

        {/* Customer Support Links */}
        <div>
          <h4 className="text-sm font-semibold tracking-widest text-accent mb-6 uppercase">CUSTOMER SERVICE</h4>
          <ul className="space-y-3.5 text-xs text-cream/70 font-light">
            <li><Link to="/orders" className="hover:text-accent transition-colors">Track Your Order</Link></li>
            <li><Link to="/profile" className="hover:text-accent transition-colors">My Account</Link></li>
            <li><a href="#" className="hover:text-accent transition-colors">Return Policy</a></li>
            <li><a href="#" className="hover:text-accent transition-colors">Shipping & FAQ</a></li>
            <li><a href="#" className="hover:text-accent transition-colors">Terms of Use</a></li>
          </ul>
        </div>

        {/* Contact & Newsletter */}
        <div className="space-y-6">
          <div>
            <h4 className="text-sm font-semibold tracking-widest text-accent mb-6 uppercase">CONTACT INFO</h4>
            <ul className="space-y-3 text-xs text-cream/80 font-light">
              <li className="flex items-center"><MapPin size={14} className="mr-3 text-accent" /> 45, Golden Temple Road, Varanasi, India</li>
              <li className="flex items-center"><Phone size={14} className="mr-3 text-accent" /> +91 98765 43210</li>
              <li className="flex items-center"><Mail size={14} className="mr-3 text-accent" /> support@mohey.com</li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold tracking-widest text-accent mb-3 uppercase">NEWSLETTER SIGNUP</h4>
            <form onSubmit={handleSubscribe} className="flex relative items-center">
              <input
                type="email"
                placeholder="Enter email..."
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-primary text-xs text-cream border border-accent/25 rounded-l py-2.5 pl-3 pr-10 focus:outline-none focus:border-accent"
                required
              />
              <button
                type="submit"
                className="bg-accent hover:bg-accent-light text-primary py-2.5 px-4.5 rounded-r flex items-center justify-center transition-all duration-200"
              >
                <Send size={14} />
              </button>
            </form>
            {subscribed && (
              <p className="text-[10px] text-accent mt-2 animate-pulse">Thank you for subscribing to our newsletter!</p>
            )}
          </div>
        </div>

      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-cream/10 pt-8 flex flex-col sm:flex-row items-center justify-between text-center sm:text-left text-[11px] text-cream/45 font-light">
        <p>© 2026 Mohey Silks. All Rights Reserved.</p>
        <div className="flex space-x-6 mt-4 sm:mt-0">
          <a href="#" className="hover:text-accent transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-accent transition-colors">Terms & Conditions</a>
          <a href="#" className="hover:text-accent transition-colors">Sitemap</a>
        </div>
      </div>
    </footer>
  );
}
