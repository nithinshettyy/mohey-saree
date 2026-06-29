import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { SlidersHorizontal, ArrowUpDown, ChevronDown, Check, X, RefreshCw } from "lucide-react";
import { db } from "../../services/firebase";
import { collection, getDocs } from "firebase/firestore";
import ProductCard from "../../components/ProductCard";

const FABRICS = ["Silk", "Banarasi", "Chanderi", "Linen", "Kanjivaram"];
const OCCASIONS = ["Wedding", "Festival", "Casual", "Office", "Party"];
const CATEGORIES = ["Silk", "Cotton", "Georgette", "Designer"];

const COLORS = [
  { name: "Red", code: "#7B1C2E" },
  { name: "Green", code: "#0B4C35" },
  { name: "Gold", code: "#C9A84C" },
  { name: "Pink", code: "#FDE2E4" },
  { name: "Orange", code: "#F97316" },
  { name: "Blue", code: "#1D4ED8" },
  { name: "Yellow", code: "#FBBF24" }
];

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchUrl = searchParams.get("search") || "";
  const categoryUrl = searchParams.get("category") || "";
  const fabricUrl = searchParams.get("fabric") || "";
  const occasionUrl = searchParams.get("occasion") || "";

  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters State
  const [selectedCategories, setSelectedCategories] = useState(categoryUrl ? [categoryUrl] : []);
  const [selectedFabrics, setSelectedFabrics] = useState(fabricUrl ? [fabricUrl] : []);
  const [selectedOccasions, setSelectedOccasions] = useState(occasionUrl ? [occasionUrl] : []);
  const [selectedColors, setSelectedColors] = useState([]);
  const [priceRange, setPriceRange] = useState({ min: 0, max: 20000 });
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState("latest");

  // Mobile Filter Drawer Toggle
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Load products
  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const snap = await getDocs(collection(db, "products"));
        const items = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setProducts(items);
      } catch (err) {
        console.error("Failed to load products in shop:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  // Sync state with URL params changes
  useEffect(() => {
    if (categoryUrl) setSelectedCategories([categoryUrl]);
    if (fabricUrl) setSelectedFabrics([fabricUrl]);
    if (occasionUrl) setSelectedOccasions([occasionUrl]);
  }, [categoryUrl, fabricUrl, occasionUrl]);

  // Apply filters & sorting
  useEffect(() => {
    let result = [...products];

    // 1. Search Query
    if (searchUrl) {
      const q = searchUrl.toLowerCase();
      result = result.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.fabric.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    }

    // 2. Categories
    if (selectedCategories.length > 0) {
      result = result.filter(p => selectedCategories.includes(p.category));
    }

    // 3. Fabrics
    if (selectedFabrics.length > 0) {
      result = result.filter(p => selectedFabrics.includes(p.fabric));
    }

    // 4. Occasions
    if (selectedOccasions.length > 0) {
      result = result.filter(p =>
        p.occasions.some(occ => selectedOccasions.includes(occ))
      );
    }

    // 5. Colors (matches colors list inside products)
    if (selectedColors.length > 0) {
      result = result.filter(p =>
        p.colors.some(col =>
          selectedColors.some(selCol => col.name.toLowerCase().includes(selCol.toLowerCase()))
        )
      );
    }

    // 6. Price Range
    result = result.filter(p => p.price >= priceRange.min && p.price <= priceRange.max);

    // 7. Stock status
    if (inStockOnly) {
      result = result.filter(p => p.totalStock > 0);
    }

    // 8. Sorting
    if (sortBy === "latest") {
      result.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    } else if (sortBy === "price-low") {
      result.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-high") {
      result.sort((a, b) => b.price - a.price);
    } else if (sortBy === "discount") {
      result.sort((a, b) => (b.discount || 0) - (a.discount || 0));
    } else if (sortBy === "popularity") {
      result.sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0));
    }

    setFilteredProducts(result);
  }, [products, searchUrl, selectedCategories, selectedFabrics, selectedOccasions, selectedColors, priceRange, inStockOnly, sortBy]);

  const handleCategoryChange = (cat) => {
    setSelectedCategories(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const handleFabricChange = (fab) => {
    setSelectedFabrics(prev =>
      prev.includes(fab) ? prev.filter(f => f !== fab) : [...prev, fab]
    );
  };

  const handleOccasionChange = (occ) => {
    setSelectedOccasions(prev =>
      prev.includes(occ) ? prev.filter(o => o !== occ) : [...prev, occ]
    );
  };

  const handleColorToggle = (colName) => {
    setSelectedColors(prev =>
      prev.includes(colName) ? prev.filter(c => c !== colName) : [...prev, colName]
    );
  };

  const resetAllFilters = () => {
    setSelectedCategories([]);
    setSelectedFabrics([]);
    setSelectedOccasions([]);
    setSelectedColors([]);
    setPriceRange({ min: 0, max: 20000 });
    setInStockOnly(false);
    setSortBy("latest");
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      
      {/* Page Title & Stats */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-200 pb-5 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-heading text-slate-800 tracking-wider">
            {searchUrl ? `Search Results for "${searchUrl}"` : "Exquisite Sarees Collection"}
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-light">Showing {filteredProducts.length} unique designs</p>
        </div>

        {/* Sorting & Filter buttons */}
        <div className="flex items-center space-x-4 w-full md:w-auto mt-4 md:mt-0 justify-between md:justify-end">
          <button
            onClick={() => setIsMobileFilterOpen(true)}
            className="md:hidden flex items-center bg-cream border border-slate-200 px-4 py-2 rounded text-xs font-semibold tracking-wider text-slate-700"
          >
            <SlidersHorizontal size={14} className="mr-2" />
            FILTERS
          </button>

          <div className="flex items-center space-x-2.5">
            <span className="text-xs text-slate-400 font-light hidden sm:inline">Sort By:</span>
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-white border border-slate-200 text-xs rounded px-3 py-2 pr-8 focus:outline-none focus:border-primary appearance-none font-medium text-slate-700 cursor-pointer"
              >
                <option value="latest">Latest Arrivals</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="discount">Highest Discount</option>
                <option value="popularity">Popularity</option>
              </select>
              <ArrowUpDown size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-8">
        
        {/* ========================================================
            DESKTOP SIDEBAR FILTERS
           ======================================================== */}
        <aside className="hidden md:block w-64 flex-shrink-0 space-y-8 pr-4 border-r border-slate-200/60">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">Filter By</h3>
            <button onClick={resetAllFilters} className="text-[10px] font-bold text-primary hover:underline uppercase tracking-wider">
              Reset All
            </button>
          </div>

          {/* 1. Category */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-700 tracking-wide uppercase">Category</h4>
            <div className="space-y-2">
              {CATEGORIES.map(cat => (
                <label key={cat} className="flex items-center text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={selectedCategories.includes(cat)}
                    onChange={() => handleCategoryChange(cat)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-primary focus:ring-primary mr-2.5"
                  />
                  {cat} Sarees
                </label>
              ))}
            </div>
          </div>

          {/* 2. Fabric */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-700 tracking-wide uppercase">Fabric</h4>
            <div className="space-y-2">
              {FABRICS.map(fab => (
                <label key={fab} className="flex items-center text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={selectedFabrics.includes(fab)}
                    onChange={() => handleFabricChange(fab)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-primary focus:ring-primary mr-2.5"
                  />
                  {fab}
                </label>
              ))}
            </div>
          </div>

          {/* 3. Price Range Slider */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-700 tracking-wide uppercase">Price Range</h4>
            <div className="space-y-2">
              <input
                type="range"
                min="0"
                max="20000"
                step="500"
                value={priceRange.max}
                onChange={(e) => setPriceRange(prev => ({ ...prev, max: parseInt(e.target.value) }))}
                className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-primary"
              />
              <div className="flex justify-between text-xs text-slate-500 font-light mt-2">
                <span>₹0</span>
                <span className="font-semibold text-slate-800">Up to ₹{priceRange.max.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          {/* 4. Colors Selector */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-700 tracking-wide uppercase">Colors</h4>
            <div className="flex flex-wrap gap-2.5">
              {COLORS.map(col => {
                const isSelected = selectedColors.includes(col.name);
                return (
                  <button
                    key={col.name}
                    onClick={() => handleColorToggle(col.name)}
                    className={`h-7 w-7 rounded-full flex items-center justify-center border transition-all ${
                      isSelected ? "border-slate-800 scale-110 shadow-sm" : "border-slate-200 hover:scale-105"
                    }`}
                    style={{ backgroundColor: col.code }}
                    title={col.name}
                  >
                    {isSelected && (
                      <Check size={12} className={col.name === "Pink" || col.name === "Yellow" ? "text-slate-800" : "text-white"} />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Occasion */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-700 tracking-wide uppercase">Occasion</h4>
            <div className="space-y-2">
              {OCCASIONS.map(occ => (
                <label key={occ} className="flex items-center text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={selectedOccasions.includes(occ)}
                    onChange={() => handleOccasionChange(occ)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-primary focus:ring-primary mr-2.5"
                  />
                  {occ}
                </label>
              ))}
            </div>
          </div>

          {/* 6. Availability Toggle */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <label className="flex items-center text-xs text-slate-700 cursor-pointer select-none font-semibold uppercase">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={() => setInStockOnly(!inStockOnly)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-primary focus:ring-primary mr-2.5"
              />
              In Stock Only
            </label>
          </div>
        </aside>

        {/* ========================================================
            PRODUCT GRID AREA
           ======================================================== */}
        <main className="flex-1">
          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="animate-pulse bg-white border border-slate-100 rounded-lg h-80" />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-center py-20 bg-white border border-slate-100 rounded-lg shadow-sm">
              <RefreshCw size={48} className="mx-auto text-slate-300 stroke-[1] mb-4 animate-spin-slow" />
              <h3 className="text-base font-semibold text-slate-800 tracking-wider uppercase">No Sarees Found</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto mt-2">We couldn't find any designs matching your selection. Try clearing your filters or checking your spelling.</p>
              <button
                onClick={resetAllFilters}
                className="mt-6 bg-primary text-cream px-6 py-2.5 rounded text-xs font-semibold hover:bg-primary-light transition-all"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </main>

      </div>

      {/* ========================================================
          MOBILE FILTER DRAWER
         ======================================================== */}
      {isMobileFilterOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden md:hidden">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px]" onClick={() => setIsMobileFilterOpen(false)} />
          <div className="absolute inset-y-0 left-0 max-w-full flex pr-10">
            <div className="w-screen max-w-xs bg-white shadow-2xl flex flex-col h-full animate-slide-in-left">
              <div className="px-6 py-5 bg-cream border-b border-accent/15 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-800 tracking-wider">FILTERS</h2>
                <button onClick={() => setIsMobileFilterOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
                {/* Reset button */}
                <button onClick={resetAllFilters} className="w-full border border-primary text-primary py-2 rounded text-xs font-semibold">
                  RESET ALL
                </button>

                {/* Categories */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-700 uppercase">Categories</h4>
                  <div className="space-y-2">
                    {CATEGORIES.map(cat => (
                      <label key={cat} className="flex items-center text-xs text-slate-600">
                        <input
                          type="checkbox"
                          checked={selectedCategories.includes(cat)}
                          onChange={() => handleCategoryChange(cat)}
                          className="h-3.5 w-3.5 rounded text-primary focus:ring-primary mr-2"
                        />
                        {cat}
                      </label>
                    ))}
                  </div>
                </div>

                {/* Fabrics */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-700 uppercase">Fabrics</h4>
                  <div className="space-y-2">
                    {FABRICS.map(fab => (
                      <label key={fab} className="flex items-center text-xs text-slate-600">
                        <input
                          type="checkbox"
                          checked={selectedFabrics.includes(fab)}
                          onChange={() => handleFabricChange(fab)}
                          className="h-3.5 w-3.5 rounded text-primary focus:ring-primary mr-2"
                        />
                        {fab}
                      </label>
                    ))}
                  </div>
                </div>

                {/* Colors */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-700 uppercase">Colors</h4>
                  <div className="flex flex-wrap gap-2">
                    {COLORS.map(col => {
                      const isSelected = selectedColors.includes(col.name);
                      return (
                        <button
                          key={col.name}
                          onClick={() => handleColorToggle(col.name)}
                          className={`h-7 w-7 rounded-full flex items-center justify-center border ${
                            isSelected ? "border-slate-800 scale-105" : "border-slate-200"
                          }`}
                          style={{ backgroundColor: col.code }}
                        >
                          {isSelected && <Check size={12} className="text-white" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Occasions */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-700 uppercase">Occasions</h4>
                  <div className="space-y-2">
                    {OCCASIONS.map(occ => (
                      <label key={occ} className="flex items-center text-xs text-slate-600">
                        <input
                          type="checkbox"
                          checked={selectedOccasions.includes(occ)}
                          onChange={() => handleOccasionChange(occ)}
                          className="h-3.5 w-3.5 rounded text-primary focus:ring-primary mr-2"
                        />
                        {occ}
                      </label>
                    ))}
                  </div>
                </div>

                {/* Stock status */}
                <div className="pt-2 border-t border-slate-100">
                  <label className="flex items-center text-xs font-bold text-slate-700 uppercase">
                    <input
                      type="checkbox"
                      checked={inStockOnly}
                      onChange={() => setInStockOnly(!inStockOnly)}
                      className="h-3.5 w-3.5 rounded text-primary mr-2"
                    />
                    In Stock Only
                  </label>
                </div>
              </div>

              <div className="p-4 border-t border-slate-100 bg-cream">
                <button
                  onClick={() => setIsMobileFilterOpen(false)}
                  className="w-full bg-primary text-cream py-3 rounded text-xs font-bold uppercase tracking-wider"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
