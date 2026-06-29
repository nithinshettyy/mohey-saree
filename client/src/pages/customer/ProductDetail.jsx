import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Heart, ShoppingBag, Share2, MessageSquare, Star, ShieldCheck, Truck, RotateCcw, Calendar, Check, AlertTriangle } from "lucide-react";
import { db } from "../../services/firebase";
import { doc, getDoc, collection, query, where, getDocs, limit, addDoc } from "firebase/firestore";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { useAuth } from "../../context/AuthContext";
import ProductCard from "../../components/ProductCard";

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { currentUser } = useAuth();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedSize, setSelectedSize] = useState("Free Size");
  const [quantity, setQuantity] = useState(1);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  
  // Rating/Review Form
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState("");

  // Share tooltip
  const [showShareTooltip, setShowShareTooltip] = useState(false);

  // Zoom lens state
  const [zoomStyle, setZoomStyle] = useState({ display: "none" });

  useEffect(() => {
    const fetchProductDetails = async () => {
      setLoading(true);
      try {
        const docRef = doc(db, "products", id);
        const docSnap = await getDoc(docRef);

        if (!docSnap.exists()) {
          console.error("Product not found");
          setProduct(null);
          setLoading(false);
          return;
        }

        const data = { id: docSnap.id, ...docSnap.data() };
        setProduct(data);
        setSelectedImage(0);
        
        // Default color selection
        if (data.colors && data.colors.length > 0) {
          setSelectedColor(data.colors[0].name);
        }

        // Increment view count in background
        const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000";
        // Safe backend call if available, otherwise frontend update
        try {
          await db.collection("products").doc(id).update({
            viewCount: (data.viewCount || 0) + 1
          });
        } catch(e) {
          // ignore
        }

        // Fetch related products (same category, exclude current)
        const relQuery = query(
          collection(db, "products"),
          where("category", "==", data.category),
          limit(5)
        );
        const relSnap = await getDocs(relQuery);
        const relItems = relSnap.docs
          .map(doc => ({ id: doc.id, ...doc.data() }))
          .filter(p => p.id !== data.id)
          .slice(0, 4);
        setRelatedProducts(relItems);

        // Fetch approved reviews
        const revQuery = query(
          collection(db, "reviews"),
          where("productId", "==", data.id),
          where("status", "==", "Approved")
        );
        const revSnap = await getDocs(revQuery);
        setReviews(revSnap.docs.map(doc => doc.data()));

      } catch (err) {
        console.error("Error loading product details:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchProductDetails();
  }, [id]);

  // Image Zoom on Hover (Lens effect)
  const handleMouseMove = (e) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.pageX - left - window.scrollX) / width) * 100;
    const y = ((e.pageY - top - window.scrollY) / height) * 100;
    setZoomStyle({
      display: "block",
      backgroundPosition: `${x}% ${y}%`,
      backgroundImage: `url(${product?.images[selectedImage]})`,
      backgroundSize: "200%"
    });
  };

  const handleMouseLeave = () => {
    setZoomStyle({ display: "none" });
  };

  // Pricing & Stock
  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 animate-pulse">
          <div className="bg-slate-100 rounded-lg aspect-[3/4]" />
          <div className="space-y-6">
            <div className="h-8 bg-slate-100 rounded w-3/4" />
            <div className="h-4 bg-slate-100 rounded w-1/4" />
            <div className="h-20 bg-slate-100 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <AlertTriangle size={48} className="mx-auto text-red-500 mb-4" />
        <h2 className="text-xl font-bold font-heading text-slate-800">DESIGN NOT FOUND</h2>
        <p className="text-xs text-slate-400 mt-2">The product you are looking for does not exist or has been removed.</p>
        <Link to="/shop" className="mt-6 inline-block bg-primary text-cream px-6 py-2.5 rounded text-xs font-semibold">
          Back to Shop
        </Link>
      </div>
    );
  }

  const isFavorite = isInWishlist(product.id);
  const stockKey = `${selectedColor}_${selectedSize}`;
  const stockAvailable = product.stock[stockKey] || 0;
  const isOutOfStock = stockAvailable === 0;

  // Shipping delivery calculation (today + 5 business days)
  const getDeliveryDate = () => {
    let date = new Date();
    let businessDays = 0;
    while (businessDays < 5) {
      date.setDate(date.getDate() + 1);
      const day = date.getDay();
      if (day !== 0 && day !== 6) {
        businessDays++;
      }
    }
    return date.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  };

  const handleAddToCartClick = () => {
    if (isOutOfStock) return;
    addToCart(product, selectedColor, selectedSize, quantity);
  };

  const handleBuyNowClick = () => {
    if (isOutOfStock) return;
    addToCart(product, selectedColor, selectedSize, quantity);
    navigate("/checkout");
  };

  const handleShareClick = () => {
    navigator.clipboard.writeText(window.location.href);
    setShowShareTooltip(true);
    setTimeout(() => setShowShareTooltip(false), 2000);
  };

  const handleShareWhatsApp = () => {
    const text = `Check out this gorgeous saree from Mohey: ${product.name} (₹${product.price}) - ${window.location.href}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      navigate("/login");
      return;
    }
    if (!newComment.trim()) return;

    try {
      await addDoc(collection(db, "reviews"), {
        id: "REV-" + Math.floor(100000 + Math.random() * 900000),
        productId: product.id,
        productName: product.name,
        customerId: currentUser.uid,
        customerName: currentUser.displayName || "Customer",
        customerPhoto: currentUser.photoURL || "",
        rating: newRating,
        comment: newComment,
        status: "Pending", // Admin moderate screening
        createdAt: new Date()
      });

      // Admin notification log
      await addDoc(collection(db, "notifications"), {
        userId: "admin",
        title: "New Review Moderation",
        message: `New review submitted for ${product.name} awaiting approval.`,
        type: "User",
        isRead: false,
        createdAt: new Date()
      });

      setNewComment("");
      setReviewSuccess("Thank you! Your review has been submitted and will be visible once approved by our team.");
      setTimeout(() => {
        setReviewSuccess("");
        setShowReviewForm(false);
      }, 5000);
    } catch (error) {
      console.error("Error submitting review:", error);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      
      {/* 1. PRODUCT DETAIL CONTENT */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-16">
        
        {/* Left Side: Images Viewer */}
        <div className="space-y-4">
          {/* Main Display with zoom */}
          <div
            className="relative aspect-[3/4] overflow-hidden bg-slate-100 rounded-lg border border-slate-200 cursor-crosshair"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            <img
              src={product.images[selectedImage] || "https://placehold.co/600x800?text=Mohey"}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            {/* Zoom display lens */}
            <div
              className="absolute inset-0 pointer-events-none border border-slate-200 bg-no-repeat rounded-lg"
              style={zoomStyle}
            />

            {product.discount > 0 && !isOutOfStock && (
              <span className="absolute left-4 top-4 bg-primary text-cream text-[10px] font-bold px-3 py-1 rounded shadow uppercase">
                {product.discount}% OFF
              </span>
            )}
            
            {isOutOfStock && (
              <div className="absolute inset-0 bg-white/40 flex items-center justify-center">
                <span className="bg-slate-900/80 text-cream text-xs font-semibold px-4 py-2 rounded tracking-widest uppercase">
                  Out of Stock
                </span>
              </div>
            )}
          </div>

          {/* Thumbnail Strip */}
          <div className="grid grid-cols-4 gap-3.5">
            {product.images.map((img, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedImage(idx)}
                className={`aspect-square rounded overflow-hidden border bg-slate-50 transition-all ${
                  idx === selectedImage ? "border-primary ring-1 ring-primary" : "border-slate-200 hover:border-primary/50"
                }`}
              >
                <img src={img} alt={`thumbnail ${idx}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Right Side: Product Details */}
        <div className="space-y-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400 font-medium mb-1.5">{product.fabric} • {product.category}</p>
            <h1 className="text-xl sm:text-3xl font-bold font-heading text-slate-800 leading-tight">
              {product.name}
            </h1>
            
            {/* Rating summary */}
            <div className="flex items-center space-x-2 mt-3">
              <div className="flex space-x-0.5 text-accent">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={16}
                    className={i < Math.round(product.ratings || 0) ? "fill-accent text-accent" : "text-slate-200"}
                  />
                ))}
              </div>
              <span className="text-xs text-slate-500 font-light mt-0.5">({product.reviewsCount || 0} customer reviews)</span>
            </div>
          </div>

          {/* Pricing */}
          <div className="flex items-center space-x-4 py-2.5 border-t border-b border-slate-100">
            <span className="text-2xl font-bold text-slate-900">
              ₹{product.price.toLocaleString("en-IN")}
            </span>
            {product.originalPrice > product.price && (
              <>
                <span className="text-sm text-slate-400 line-through">
                  ₹{product.originalPrice.toLocaleString("en-IN")}
                </span>
                <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                  Save {product.discount}%
                </span>
              </>
            )}
          </div>

          {/* Colour Swatches */}
          <div className="space-y-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700">Selected Colour: <span className="font-semibold text-slate-500">{selectedColor}</span></span>
            <div className="flex space-x-3.5">
              {product.colors.map(col => {
                const isSelected = selectedColor === col.name;
                return (
                  <button
                    key={col.name}
                    onClick={() => {
                      setSelectedColor(col.name);
                    }}
                    className={`h-9 w-9 rounded-full flex items-center justify-center border transition-all ${
                      isSelected ? "border-slate-800 scale-110 shadow-sm" : "border-slate-200 hover:scale-105"
                    }`}
                    style={{ backgroundColor: col.code }}
                    title={col.name}
                  >
                    {isSelected && <Check size={14} className="text-white drop-shadow-sm" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Size Selector */}
          <div className="space-y-2.5">
            <div className="flex justify-between items-center max-w-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">Size</span>
              <a href="#" className="text-[10px] font-bold text-primary hover:underline uppercase tracking-wider">Size Guide</a>
            </div>
            <div className="flex space-x-3">
              {product.sizes.map(size => {
                const isSelected = selectedSize === size;
                return (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`px-4 py-2 border text-xs font-semibold rounded uppercase transition-all duration-200 ${
                      isSelected
                        ? "bg-primary border-primary text-cream"
                        : "bg-white border-slate-200 text-slate-700 hover:border-slate-400"
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Stock Status */}
          <div className="flex items-center space-x-6 py-2">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">Quantity</span>
              <div className="flex items-center border border-slate-200 rounded bg-white">
                <button
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  className="px-3 py-1.5 text-slate-500 hover:bg-slate-50"
                  disabled={isOutOfStock}
                >
                  -
                </button>
                <span className="px-4 text-xs font-semibold text-slate-800">{quantity}</span>
                <button
                  onClick={() => setQuantity(q => Math.min(stockAvailable, q + 1))}
                  className="px-3 py-1.5 text-slate-500 hover:bg-slate-50"
                  disabled={isOutOfStock}
                >
                  +
                </button>
              </div>
            </div>

            {/* Stock status indicator */}
            <div className="pt-5">
              {isOutOfStock ? (
                <span className="text-xs font-bold text-red-500 uppercase flex items-center">
                  <AlertTriangle size={14} className="mr-1.5" /> Out of stock in this option
                </span>
              ) : stockAvailable <= 3 ? (
                <span className="text-xs font-bold text-amber-500 uppercase flex items-center animate-pulse">
                  Only {stockAvailable} left in stock!
                </span>
              ) : (
                <span className="text-xs font-medium text-emerald-600 uppercase flex items-center">
                  <Check size={14} className="mr-1.5" /> In Stock
                </span>
              )}
            </div>
          </div>

          {/* Action Buttons: Add, Buy, Wishlist */}
          <div className="flex flex-col sm:flex-row gap-4 pt-4 border-t border-slate-100">
            <button
              onClick={handleAddToCartClick}
              disabled={isOutOfStock}
              className={`flex-1 py-4.5 rounded-lg text-xs font-semibold tracking-widest uppercase transition-all flex items-center justify-center ${
                isOutOfStock
                  ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                  : "bg-white border border-primary text-primary hover:bg-cream hover:shadow"
              }`}
            >
              <ShoppingBag size={15} className="mr-2" />
              Add to Bag
            </button>
            
            <button
              onClick={handleBuyNowClick}
              disabled={isOutOfStock}
              className={`flex-1 py-4.5 rounded-lg text-xs font-semibold tracking-widest uppercase transition-all flex items-center justify-center ${
                isOutOfStock
                  ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                  : "bg-primary text-cream hover:bg-primary-light hover:shadow-lg shadow-primary/10"
              }`}
            >
              Buy It Now
            </button>

            <button
              onClick={() => toggleWishlist(product)}
              className="p-4 border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 transition-all flex justify-center items-center"
              title={isFavorite ? "Remove from wishlist" : "Add to wishlist"}
            >
              <Heart size={18} className={isFavorite ? "fill-primary text-primary" : "text-slate-500"} />
            </button>
          </div>

          {/* Delivery & Share options */}
          <div className="bg-cream border border-accent/10 rounded-lg p-5 space-y-4 text-xs text-slate-600">
            <div className="flex items-start">
              <Truck size={16} className="text-primary mr-3.5 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-800">Estimated Delivery Date</p>
                <p className="font-light mt-0.5">By <span className="font-bold text-slate-800">{getDeliveryDate()}</span></p>
              </div>
            </div>
            <div className="flex items-start">
              <Calendar size={16} className="text-primary mr-3.5 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-800">Standard 5-Day Delivery</p>
                <p className="font-light mt-0.5">Safe and sanitized packaging. Direct dispatch from Varanasi / Kanchipuram looms.</p>
              </div>
            </div>

            {/* Sharing buttons */}
            <div className="border-t border-slate-200/50 pt-4 flex items-center justify-between">
              <span className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">Share Design:</span>
              <div className="flex space-x-3.5">
                <button
                  onClick={handleShareWhatsApp}
                  className="bg-emerald-500 hover:bg-emerald-600 text-cream px-3 py-1.5 rounded text-[10px] font-semibold flex items-center transition-colors"
                >
                  WhatsApp
                </button>
                <div className="relative">
                  <button
                    onClick={handleShareClick}
                    className="border border-slate-300 hover:bg-slate-50 text-slate-700 px-3 py-1.5 rounded text-[10px] font-semibold flex items-center transition-colors"
                  >
                    <Share2 size={10} className="mr-1" /> Copy Link
                  </button>
                  {showShareTooltip && (
                    <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-slate-900 text-cream text-[10px] px-2.5 py-1 rounded shadow-lg whitespace-nowrap animate-fade-in z-20">
                      Link copied!
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* 2. SPECIFICATIONS TABLE */}
      <section className="border-t border-slate-200 pt-10 mb-16">
        <h2 className="text-base font-bold text-slate-800 uppercase tracking-wider mb-6">Fabric & Washing Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs text-slate-600 leading-relaxed">
          <div className="space-y-4">
            <div className="flex border-b border-slate-100 pb-3 justify-between">
              <span className="font-semibold text-slate-500">Material Fabric</span>
              <span className="font-medium text-slate-800">{product.fabric} Silk Blend</span>
            </div>
            <div className="flex border-b border-slate-100 pb-3 justify-between">
              <span className="font-semibold text-slate-500">Category Layer</span>
              <span className="font-medium text-slate-800">{product.category} Sarees</span>
            </div>
            <div className="flex border-b border-slate-100 pb-3 justify-between">
              <span className="font-semibold text-slate-500">Blouse Piece Included</span>
              <span className="font-medium text-slate-800">Yes (80cm running material)</span>
            </div>
          </div>
          <div className="space-y-4">
            <div className="flex border-b border-slate-100 pb-3 justify-between">
              <span className="font-semibold text-slate-500">Washing Instructions</span>
              <span className="font-medium text-slate-800">Dry Clean Only. Iron on reverse low heat.</span>
            </div>
            <div className="flex border-b border-slate-100 pb-3 justify-between">
              <span className="font-semibold text-slate-500">GST Percentage</span>
              <span className="font-medium text-slate-800">5% Standard CGST/SGST Included</span>
            </div>
            <div className="flex border-b border-slate-100 pb-3 justify-between">
              <span className="font-semibold text-slate-500">Brand Weaver</span>
              <span className="font-medium text-slate-800">Mohey Handloom Initiative</span>
            </div>
          </div>
        </div>

        {/* Rich Description */}
        <div className="mt-8 prose prose-sm max-w-none text-xs text-slate-500 leading-relaxed">
          <h4 className="font-bold text-slate-800 uppercase tracking-wider mb-3">Product Description</h4>
          <div dangerouslySetInnerHTML={{ __html: product.description }} />
        </div>
      </section>

      {/* 3. REVIEWS SECTION WITH FORM */}
      <section className="border-t border-slate-200 pt-10 mb-16">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-base font-bold text-slate-800 uppercase tracking-wider">Customer Reviews ({reviews.length})</h2>
          <button
            onClick={() => setShowReviewForm(!showReviewForm)}
            className="bg-primary text-cream px-4 py-2 text-xs font-semibold rounded hover:bg-primary-light"
          >
            {showReviewForm ? "Cancel" : "Write a Review"}
          </button>
        </div>

        {/* Review Form */}
        {showReviewForm && (
          <form onSubmit={handleReviewSubmit} className="bg-cream border border-accent/15 p-6 rounded-lg max-w-2xl mb-8 space-y-4 animate-fade-in">
            <h3 className="text-sm font-bold text-slate-800 uppercase">Submit Your Review</h3>
            
            <div className="flex items-center space-x-3">
              <span className="text-xs text-slate-600">Select Rating:</span>
              <div className="flex space-x-1.5 text-accent">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setNewRating(star)}
                    className="focus:outline-none hover:scale-110 transition-transform"
                  >
                    <Star size={20} className={star <= newRating ? "fill-accent text-accent" : "text-slate-200"} />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-slate-600 block">Review Comment</label>
              <textarea
                rows="4"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Share your experience wearing this saree, the weave quality, and packaging..."
                className="w-full bg-white border border-slate-300 rounded p-3 text-xs focus:outline-none focus:border-primary"
                required
              />
            </div>

            <button
              type="submit"
              className="bg-primary hover:bg-primary-light text-cream px-6 py-2.5 rounded text-xs font-semibold transition-all shadow"
            >
              Submit For Approval
            </button>
            {reviewSuccess && <p className="text-xs text-emerald-600 font-medium mt-2">{reviewSuccess}</p>}
          </form>
        )}

        {/* Reviews List */}
        <div className="space-y-6">
          {reviews.length === 0 ? (
            <p className="text-xs text-slate-400 font-light italic">No reviews have been posted for this product yet.</p>
          ) : (
            reviews.map((rev, index) => (
              <div key={index} className="pb-6 border-b border-slate-100 last:border-0">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center">
                    <img
                      src={rev.customerPhoto || "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=80&q=80"}
                      alt={rev.customerName}
                      className="w-9 h-9 rounded-full object-cover mr-3 border border-slate-100 shadow-sm"
                    />
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">{rev.customerName}</h4>
                      <div className="flex space-x-0.5 text-accent mt-0.5">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            size={12}
                            className={i < rev.rating ? "fill-accent text-accent" : "text-slate-200"}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 font-light">
                    {rev.createdAt?.seconds ? new Date(rev.createdAt.seconds * 1000).toLocaleDateString() : new Date(rev.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-xs text-slate-600 font-light leading-relaxed pl-12">"{rev.comment}"</p>
                
                {/* Admin Reply */}
                {rev.reply && (
                  <div className="mt-3.5 ml-12 bg-cream border-l-2 border-primary p-3 rounded-r text-xs">
                    <p className="font-bold text-primary">Mohey Team Response:</p>
                    <p className="text-slate-600 mt-1 font-light italic">"{rev.reply}"</p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* 4. RELATED PRODUCTS GRID */}
      {relatedProducts.length > 0 && (
        <section className="border-t border-slate-200 pt-10">
          <h2 className="text-base font-bold text-slate-800 uppercase tracking-wider mb-6">You May Also Like</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {relatedProducts.map(p => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

    </div>
  );
}
