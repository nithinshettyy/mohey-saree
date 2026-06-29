import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, MessageSquare, Star, ArrowRight, Activity, Smile, Heart, CheckCircle2 } from "lucide-react";
import { db } from "../../services/firebase";
import { collection, query, where, getDocs, limit } from "firebase/firestore";
import { seedDatabase } from "../../services/dbSeeder";
import ProductCard from "../../components/ProductCard";

const HERO_SLIDES = [
  {
    image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1920&q=80",
    title: "The Royal Heritage Collection",
    subtitle: "Handwoven pure Kanjivaram silks tailored for timeless elegance."
  },
  {
    image: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=1920&q=80",
    title: "Golden Banarasi Brocades",
    subtitle: "Rich gold zari jaal weaves direct from the handlooms of Varanasi."
  },
  {
    image: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=1920&q=80",
    title: "Lightweight Chanderi Pastels",
    subtitle: "Breathable silk-cotton blends embellished with delicate floral motifs."
  }
];

const FABRICS = [
  { name: "Silk", image: "✨" },
  { name: "Banarasi", image: "🏆" },
  { name: "Chanderi", image: "🌸" },
  { name: "Linen", image: "🌾" },
  { name: "Kanjivaram", image: "👑" }
];

const OCCASIONS = [
  { name: "Wedding", image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=400&q=80" },
  { name: "Festival", image: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=400&q=80" },
  { name: "Casual", image: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=400&q=80" },
  { name: "Office", image: "https://images.unsplash.com/photo-1610030469668-93535c17b6b3?auto=format&fit=crop&w=400&q=80" },
  { name: "Party", image: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=400&q=80" }
];

const REVIEWS = [
  { name: "Deepika Sharma", rating: 5, comment: "The crimson Kanjivaram saree was absolutely breath-taking. The weight and shine of the silk were of premium quality. Perfect bridal choice!", photo: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80" },
  { name: "Ananya Iyer", rating: 5, comment: "Beautiful Banarasi brocade, extremely soft draping and high-quality gold zari threads. Customer service was also very helpful.", photo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80" },
  { name: "Priyanka Patel", rating: 4, comment: "I purchased a pastel Chanderi saree for daily office wear. It is so comfortable and light! Highly recommend Mohey for authentic fabrics.", photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80" }
];

export default function Home() {
  const navigate = useNavigate();
  const [currentHeroSlide, setCurrentHeroSlide] = useState(0);
  const [newArrivals, setNewArrivals] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Auto-seed and fetch data
  useEffect(() => {
    const initData = async () => {
      setLoading(true);
      try {
        // Run seed check first
        await seedDatabase();

        // Fetch products
        const productsSnap = await getDocs(collection(db, "products"));
        const allProds = productsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        // New Arrivals: newest 6
        const sortedArrivals = [...allProds]
          .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
          .slice(0, 6);
        setNewArrivals(sortedArrivals);

        // Best sellers: sort by soldCount
        const sortedSellers = [...allProds]
          .sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0))
          .slice(0, 4);
        setBestSellers(sortedSellers);

        // Fetch categories
        const catSnap = await getDocs(collection(db, "categories"));
        setCategories(catSnap.docs.map(doc => doc.data()).sort((a, b) => a.order - b.order));
      } catch (error) {
        console.error("Error loading home page database content:", error);
      } finally {
        setLoading(false);
      }
    };
    initData();
  }, []);

  // Autoplay hero slider
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentHeroSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const handlePrevSlide = () => {
    setCurrentHeroSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const handleNextSlide = () => {
    setCurrentHeroSlide((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  return (
    <div className="relative pb-16">
      
      {/* 1. HERO BANNER SLIDER */}
      <section className="relative h-[65vh] sm:h-[80vh] w-full overflow-hidden bg-slate-900">
        {HERO_SLIDES.map((slide, idx) => (
          <div
            key={idx}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              idx === currentHeroSlide ? "opacity-100 z-10" : "opacity-0 z-0"
            }`}
          >
            {/* Background Image overlay */}
            <div className="absolute inset-0 bg-slate-950/40 z-10" />
            <img
              src={slide.image}
              alt={slide.title}
              className="w-full h-full object-cover transform scale-105 transition-transform duration-[5000ms]"
            />
            {/* Content Overlay */}
            <div className="absolute inset-0 z-20 flex flex-col justify-center items-center text-center px-4 sm:px-6">
              <span className="text-[10px] sm:text-xs font-semibold tracking-[0.3em] text-accent uppercase mb-3 animate-fade-in">
                MOHEY SILKS
              </span>
              <h1 className="text-3xl sm:text-5xl md:text-6xl font-heading font-bold text-cream max-w-4xl leading-tight mb-4 drop-shadow">
                {slide.title}
              </h1>
              <p className="text-xs sm:text-sm md:text-base text-cream/80 max-w-xl font-light tracking-wide mb-8">
                {slide.subtitle}
              </p>
              <Link
                to="/shop"
                className="bg-primary hover:bg-primary-light text-cream hover:border-accent text-xs font-semibold tracking-widest uppercase px-8 py-3.5 border border-primary rounded transition-all duration-300 shadow-xl"
              >
                EXPLORE COLLECTION
              </Link>
            </div>
          </div>
        ))}

        {/* Slide Navigation Arrows */}
        <button
          onClick={handlePrevSlide}
          className="absolute left-4 top-1/2 -translate-y-1/2 z-20 bg-white/10 hover:bg-white/20 p-2.5 rounded-full text-cream hover:scale-105 transition-all focus:outline-none"
        >
          <ChevronLeft size={20} />
        </button>
        <button
          onClick={handleNextSlide}
          className="absolute right-4 top-1/2 -translate-y-1/2 z-20 bg-white/10 hover:bg-white/20 p-2.5 rounded-full text-cream hover:scale-105 transition-all focus:outline-none"
        >
          <ChevronRight size={20} />
        </button>

        {/* Slide Navigation Dots */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex space-x-2.5">
          {HERO_SLIDES.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentHeroSlide(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === currentHeroSlide ? "w-6 bg-accent" : "w-1.5 bg-white/50"
              }`}
            />
          ))}
        </div>
      </section>

      {/* 2. SHOP BY FABRIC (ICON GRID) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12">
        <div className="text-center mb-8">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 uppercase tracking-widest">Shop By Fabric</h2>
          <div className="w-16 h-0.5 bg-accent mx-auto mt-2.5" />
        </div>
        
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {FABRICS.map((fabric, idx) => (
            <Link
              key={idx}
              to={`/shop?fabric=${fabric.name}`}
              className="bg-white border border-accent/15 hover:border-primary hover:shadow-md py-6 px-4 rounded-lg flex flex-col items-center justify-center text-center transition-all duration-200 group"
            >
              <span className="text-3xl mb-3.5 group-hover:scale-110 transition-transform duration-200">{fabric.image}</span>
              <span className="text-xs font-semibold text-slate-700 tracking-wider group-hover:text-primary uppercase">
                {fabric.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. NEW ARRIVALS (HORIZONTAL ROW) */}
      <section className="bg-cream-dark/30 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-800 uppercase tracking-widest">New Arrivals</h2>
              <div className="w-12 h-0.5 bg-accent mt-2" />
            </div>
            <Link to="/shop" className="text-xs font-bold text-primary hover:text-primary-light flex items-center tracking-wider">
              VIEW ALL <ArrowRight size={14} className="ml-1" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="animate-pulse bg-white border border-slate-100 rounded-lg h-72" />
              ))}
            </div>
          ) : (
            <div className="flex space-x-6 overflow-x-auto pb-4 scrollbar-thin">
              {newArrivals.map((product) => (
                <div key={product.id} className="w-64 flex-shrink-0">
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. SHOP BY CATEGORY (CLICKABLE TILES) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-10">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 uppercase tracking-widest">Shop By Category</h2>
          <div className="w-16 h-0.5 bg-accent mx-auto mt-2.5" />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {categories.length > 0 ? (
            categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/shop?category=${cat.name}`}
                className="group relative aspect-[4/3] rounded-lg overflow-hidden shadow border border-accent/15"
              >
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-900/10 to-transparent z-10" />
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute bottom-4 left-4 z-20">
                  <h3 className="text-cream font-bold text-sm tracking-wider uppercase">{cat.name} Sarees</h3>
                  <span className="text-[10px] text-accent font-semibold tracking-widest flex items-center mt-1">
                    EXPLORE <ArrowRight size={10} className="ml-1" />
                  </span>
                </div>
              </Link>
            ))
          ) : (
            [...Array(4)].map((_, i) => (
              <div key={i} className="animate-pulse bg-slate-100 rounded-lg aspect-[4/3]" />
            ))
          )}
        </div>
      </section>

      {/* 5. BEST SELLERS (GRID OF TOP 4 PRODUCTS) */}
      <section className="bg-primary/5 py-16 border-t border-b border-primary/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-800 uppercase tracking-widest">Best Sellers</h2>
            <div className="w-16 h-0.5 bg-accent mx-auto mt-2.5" />
          </div>

          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="animate-pulse bg-white rounded-lg h-72" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {bestSellers.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 6. SHOP BY OCCASION (TILES) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-10">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 uppercase tracking-widest">Shop By Occasion</h2>
          <div className="w-16 h-0.5 bg-accent mx-auto mt-2.5" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {OCCASIONS.map((occ, idx) => (
            <Link
              key={idx}
              to={`/shop?occasion=${occ.name}`}
              className="group relative aspect-square rounded-lg overflow-hidden shadow-sm border border-slate-100"
            >
              <div className="absolute inset-0 bg-slate-950/40 group-hover:bg-slate-950/50 transition-colors z-10" />
              <img
                src={occ.image}
                alt={occ.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <span className="text-cream text-xs font-bold tracking-widest uppercase border border-cream/35 px-3 py-1.5 group-hover:bg-cream group-hover:text-primary transition-all">
                  {occ.name}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 7. CUSTOMER REVIEWS */}
      <section className="bg-cream-dark/20 py-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="text-center mb-8">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-800 uppercase tracking-widest">Customer Reviews</h2>
            <div className="w-16 h-0.5 bg-accent mx-auto mt-2.5" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {REVIEWS.map((rev, idx) => (
              <div key={idx} className="bg-white border border-accent/10 p-6 rounded-lg shadow-sm flex flex-col justify-between items-center text-center">
                <div className="flex flex-col items-center">
                  <img src={rev.photo} alt={rev.name} className="w-14 h-14 rounded-full object-cover border-2 border-accent mb-4 shadow" />
                  <div className="flex space-x-1 mb-3">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        size={14}
                        className={i < rev.rating ? "fill-accent text-accent" : "text-slate-200"}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-slate-600 font-light italic leading-relaxed">"{rev.comment}"</p>
                </div>
                <h4 className="text-xs font-bold text-slate-800 mt-5 uppercase tracking-wide">— {rev.name}</h4>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. INSTAGRAM FEED PLACEHOLDER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-8">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 uppercase tracking-widest">Follow Us On Instagram</h2>
          <a href="#" className="text-xs font-bold text-primary mt-1 inline-block tracking-wider">@mohey_silks</a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {[
            "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=300&q=80",
            "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=300&q=80",
            "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=300&q=80",
            "https://images.unsplash.com/photo-1610030469668-93535c17b6b3?auto=format&fit=crop&w=300&q=80",
            "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=300&q=80",
            "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=300&q=80"
          ].map((img, idx) => (
            <div key={idx} className="relative aspect-square overflow-hidden rounded bg-slate-100 border border-slate-100 group cursor-pointer">
              <div className="absolute inset-0 bg-primary/20 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10 flex items-center justify-center">
                <span className="text-cream text-[10px] font-bold tracking-widest border border-white/50 px-2 py-1 uppercase">View Post</span>
              </div>
              <img
                src={img}
                alt="Instagram"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
          ))}
        </div>
      </section>

      {/* 9. FLOATING WHATSAPP BUTTON */}
      <a
        href="https://wa.me/919876543210?text=Hi%20Mohey%2C%20I%20am%20interested%20in%20your%20saree%20collection!"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-40 bg-emerald-500 hover:bg-emerald-600 text-cream p-4 rounded-full shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all duration-300"
        title="Chat with us on WhatsApp"
      >
        <MessageSquare className="fill-cream" size={24} />
      </a>

    </div>
  );
}
