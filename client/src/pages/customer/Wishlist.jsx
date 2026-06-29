import React from "react";
import { Link } from "react-router-dom";
import { Heart, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { useWishlist } from "../../context/WishlistContext";
import { useCart } from "../../context/CartContext";

export default function Wishlist() {
  const { wishlistItems, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();

  const handleMoveToCart = (product) => {
    // Default color and size for adding from wishlist
    const defaultColor = product.colors && product.colors.length > 0 ? product.colors[0].name : "Crimson";
    const defaultSize = "Free Size";

    addToCart(product, defaultColor, defaultSize, 1);
    removeFromWishlist(product.id);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="border-b border-slate-200 pb-5 mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold font-heading text-slate-800 tracking-wider">YOUR WISHLIST</h1>
        <p className="text-xs text-slate-400 mt-1 font-light">Saved designs you love</p>
      </div>

      {wishlistItems.length === 0 ? (
        <div className="text-center py-24 bg-white border border-slate-100 rounded-lg shadow-sm">
          <Heart size={64} className="mx-auto text-slate-200 stroke-[1] mb-4" />
          <h3 className="text-sm font-semibold text-slate-700 tracking-wider uppercase">Your wishlist is empty</h3>
          <p className="text-xs text-slate-400 max-w-xs mx-auto mt-2">Browse our catalog and heart your favorite designs to save them here.</p>
          <Link
            to="/shop"
            className="mt-6 inline-block bg-primary text-cream px-6 py-2.5 rounded text-xs font-semibold hover:bg-primary-light transition-all"
          >
            Start Exploring
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {wishlistItems.map((product) => (
            <div
              key={product.id}
              className="bg-white border border-accent/10 rounded-lg overflow-hidden shadow-sm hover:shadow-md flex flex-col justify-between"
            >
              {/* Product Image Area */}
              <div className="relative aspect-[3/4] overflow-hidden bg-slate-50 group">
                <Link to={`/product/${product.id}`}>
                  <img
                    src={product.images && product.images[0] ? product.images[0] : "https://placehold.co/400x530"}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
                  />
                </Link>
                
                {/* Delete button */}
                <button
                  onClick={() => removeFromWishlist(product.id)}
                  className="absolute right-3 top-3 bg-white/90 p-2 rounded-full shadow hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors"
                  title="Remove item"
                >
                  <Trash2 size={13} />
                </button>
              </div>

              {/* Product Details Area */}
              <div className="p-4 flex-grow flex flex-col justify-between">
                <div>
                  <p className="text-[9px] uppercase tracking-widest text-slate-400 mb-1">{product.fabric} • {product.category}</p>
                  <Link to={`/product/${product.id}`} className="text-xs font-semibold text-slate-800 line-clamp-1 hover:text-primary transition-colors">
                    {product.name}
                  </Link>
                  <div className="flex items-center space-x-2 mt-2">
                    <span className="text-xs font-bold text-slate-900">
                      ₹{product.price.toLocaleString("en-IN")}
                    </span>
                    {product.discount > 0 && (
                      <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-1 py-0.5 rounded">
                        {product.discount}% OFF
                      </span>
                    )}
                  </div>
                </div>

                {/* Move to bag button */}
                <button
                  onClick={() => handleMoveToCart(product)}
                  className="mt-4 w-full bg-primary hover:bg-primary-light text-cream py-2 rounded text-[10px] font-bold tracking-wider uppercase flex items-center justify-center transition-all"
                >
                  <ShoppingBag size={12} className="mr-2" />
                  Move to Bag
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}
