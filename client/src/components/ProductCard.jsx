import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Heart } from "lucide-react";
import { useWishlist } from "../context/WishlistContext";

export default function ProductCard({ product }) {
  const { toggleWishlist, isInWishlist } = useWishlist();
  const navigate = useNavigate();
  const [hovered, setHovered] = useState(false);

  const isFavorite = isInWishlist(product.id);
  const isOutOfStock = product.totalStock === 0;

  const handleFavoriteClick = (e) => {
    e.stopPropagation();
    e.preventDefault();
    toggleWishlist(product);
  };

  const getBadgeText = () => {
    if (isOutOfStock) return "OUT OF STOCK";
    if (product.discount > 0) return `${product.discount}% OFF`;
    return null;
  };

  return (
    <div
      onClick={() => navigate(`/product/${product.id}`)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group relative bg-white border border-accent/10 rounded-lg overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col h-full"
    >
      {/* Product Image Area */}
      <div className="relative aspect-[3/4] overflow-hidden bg-slate-100">
        
        {/* Wishlist Heart Icon */}
        <button
          onClick={handleFavoriteClick}
          className="absolute right-3.5 top-3.5 z-10 bg-white/90 p-2 rounded-full shadow hover:bg-white hover:scale-105 transition-all duration-200 focus:outline-none"
        >
          <Heart
            size={16}
            className={`transition-colors duration-200 ${
              isFavorite ? "fill-primary text-primary" : "text-slate-400 group-hover:text-primary"
            }`}
          />
        </button>

        {/* Badges (Discount or Out of Stock) */}
        {getBadgeText() && (
          <span
            className={`absolute left-3.5 top-3.5 z-10 px-2.5 py-1 text-[9px] font-bold tracking-wider rounded uppercase text-white shadow-sm ${
              isOutOfStock ? "bg-slate-500" : "bg-primary"
            }`}
          >
            {getBadgeText()}
          </span>
        )}

        {/* Primary and Secondary Hover Image */}
        <img
          src={product.images[0] || "https://placehold.co/400x530?text=Saree"}
          alt={product.name}
          className={`w-full h-full object-cover transition-transform duration-500 ${
            hovered && product.images[1] ? "scale-105 opacity-0" : "scale-100 opacity-100"
          }`}
        />
        
        {product.images[1] && (
          <img
            src={product.images[1]}
            alt={`${product.name} alternate`}
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-500 ${
              hovered ? "scale-100 opacity-100" : "scale-95 opacity-0"
            }`}
          />
        )}

        {/* Out of Stock Overlay */}
        {isOutOfStock && (
          <div className="absolute inset-0 bg-white/40 backdrop-blur-[1px] flex items-center justify-center">
            <span className="bg-slate-900/80 text-cream text-xs font-semibold px-4 py-2 rounded tracking-widest uppercase">
              Sold Out
            </span>
          </div>
        )}
      </div>

      {/* Product Details Area */}
      <div className="p-4 flex flex-col flex-grow justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-slate-400 mb-1">{product.fabric} • {product.category}</p>
          <h3 className="text-xs sm:text-sm font-semibold text-slate-800 line-clamp-2 leading-snug group-hover:text-primary transition-colors duration-200">
            {product.name}
          </h3>
        </div>

        <div className="flex items-center space-x-2.5 mt-3 pt-2 border-t border-slate-50">
          <span className="text-sm font-bold text-slate-900">
            ₹{product.price.toLocaleString("en-IN")}
          </span>
          {product.originalPrice > product.price && (
            <>
              <span className="text-xs text-slate-400 line-through">
                ₹{product.originalPrice.toLocaleString("en-IN")}
              </span>
              <span className="text-[10px] font-bold text-emerald-600">
                ({product.discount}% OFF)
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
