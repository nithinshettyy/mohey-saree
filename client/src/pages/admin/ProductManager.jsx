import React, { useState, useEffect } from "react";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import imageCompression from "browser-image-compression";
import { Plus, Edit, Trash2, Search, Upload, Download, X, PlusCircle, MinusCircle, Check, Loader2 } from "lucide-react";
import { db, storage } from "../../services/firebase";
import { collection, getDocs, doc, setDoc, deleteDoc } from "firebase/firestore";
import { useAuth } from "../../context/AuthContext";

const CATEGORIES = ["Silk", "Cotton", "Georgette", "Designer"];
const FABRICS = ["Silk", "Banarasi", "Chanderi", "Linen", "Kanjivaram"];
const OCCASIONS = ["Wedding", "Festival", "Casual", "Office", "Party"];
const AVAILABLE_SIZES = ["S", "M", "L", "XL", "Free Size"];

export default function ProductManager() {
  const { currentUser } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Modals Toggles
  const [isOpen, setIsOpen] = useState(false);
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [editProduct, setEditProduct] = useState(null);

  // Form State
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [fabric, setFabric] = useState(FABRICS[0]);
  const [selectedOccasions, setSelectedOccasions] = useState([]);
  const [tagsInput, setTagsInput] = useState("");
  const [price, setPrice] = useState(0);
  const [originalPrice, setOriginalPrice] = useState(0);
  const [status, setStatus] = useState("Published");
  const [gstApplicable, setGstApplicable] = useState(true);
  
  const [colors, setColors] = useState([{ name: "Maroon", code: "#7B1C2E" }]);
  const [sizes, setSizes] = useState(["Free Size"]);
  const [stockMap, setStockMap] = useState({});
  const [uploadedImages, setUploadedImages] = useState([]);
  const [uploadingImages, setUploadingImages] = useState(false);

  // Bulk Upload File
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkError, setBulkError] = useState("");
  const [bulkSuccess, setBulkSuccess] = useState("");
  const [bulkLoading, setBulkLoading] = useState(false);

  // Load products
  const loadProductsList = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, "products"));
      setProducts(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProductsList();
  }, []);

  // Update stock map schema when colors/sizes lists edit
  useEffect(() => {
    const newStock = { ...stockMap };
    colors.forEach(c => {
      sizes.forEach(s => {
        const key = `${c.name}_${s}`;
        if (newStock[key] === undefined) {
          newStock[key] = 10; // default initial stock
        }
      });
    });
    setStockMap(newStock);
  }, [colors, sizes]);

  // Search Filter
  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.fabric.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // CSV Template download
  const handleDownloadTemplate = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "name,description,category,fabric,occasions,tags,brand,price,originalPrice,totalStock,colors,sizes,images,status,gstApplicable\n"
      + '"Ruby Kanjivaram Saree","Heavy gold zari border","Silk","Kanjivaram","Wedding;Festival","Bridal;Zari","Mohey",8500,10500,10,"Crimson:#7B1C2E;Gold:#C9A84C","Free Size","https://picsum.photos/400/530","Published","true"';
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "Mohey_Bulk_Upload_Template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Bulk Upload Action
  const handleBulkUploadSubmit = async (e) => {
    e.preventDefault();
    if (!bulkFile) return;

    setBulkError("");
    setBulkSuccess("");
    setBulkLoading(true);

    const reader = new FileReader();
    reader.onload = async (event) => {
      const csvText = event.target.result;
      try {
        const token = currentUser ? await currentUser.getIdToken() : "";
        const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000";

        const response = await fetch(`${apiBase}/api/products/bulk-upload`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify({ csvData: csvText })
        });

        const data = await response.json();
        if (response.ok) {
          setBulkSuccess(data.message);
          setBulkFile(null);
          loadProductsList();
          setTimeout(() => setIsBulkOpen(false), 3000);
        } else {
          setBulkError(data.message + (data.errors ? `: ${data.errors.join(", ")}` : ""));
        }
      } catch (err) {
        console.error("Bulk upload failed:", err);
        setBulkError("Failed to connect to bulk upload API.");
      } finally {
        setBulkLoading(false);
      }
    };
    reader.readAsText(bulkFile);
  };

  // Image Upload Compression
  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setUploadingImages(true);
    const options = { maxSizeMB: 0.8, maxWidthOrHeight: 1200, useWebWorker: true };
    const uploadedUrls = [...uploadedImages];

    for (const file of files) {
      try {
        const compressedFile = await imageCompression(file, options);
        // Upload stub mock url or save to Firebase Storage
        // For development robustness, we generate mock Unsplash / Picsum URLs if firebase storage is unset, otherwise upload to storage
        let fileUrl = "";
        if (storage) {
          // Real Firebase Storage upload
          const storageRef = ref(storage, `products/${Date.now()}_${file.name}`);
          const uploadTask = await uploadBytes(storageRef, compressedFile);
          fileUrl = await getDownloadURL(uploadTask.ref);
        } else {
          // Stub Mock URL
          fileUrl = URL.createObjectURL(compressedFile);
        }
        uploadedUrls.push(fileUrl);
      } catch (err) {
        console.error("Image compression/upload failed:", err);
      }
    }
    setUploadedImages(uploadedUrls);
    setUploadingImages(false);
  };

  const handleOpenNewForm = () => {
    setEditProduct(null);
    setName("");
    setDescription("");
    setCategory(CATEGORIES[0]);
    setFabric(FABRICS[0]);
    setSelectedOccasions([]);
    setTagsInput("");
    setPrice(0);
    setOriginalPrice(0);
    setStatus("Published");
    setGstApplicable(true);
    setColors([{ name: "Maroon", code: "#7B1C2E" }]);
    setSizes(["Free Size"]);
    setStockMap({});
    setUploadedImages([]);
    setIsOpen(true);
  };

  const handleOpenEditForm = (prod) => {
    setEditProduct(prod);
    setName(prod.name);
    setDescription(prod.description);
    setCategory(prod.category);
    setFabric(prod.fabric);
    setSelectedOccasions(prod.occasions || []);
    setTagsInput(prod.tags ? prod.tags.join("; ") : "");
    setPrice(prod.price);
    setOriginalPrice(prod.originalPrice || prod.price);
    setStatus(prod.status || "Published");
    setGstApplicable(prod.gstApplicable !== false);
    setColors(prod.colors || [{ name: "Maroon", code: "#7B1C2E" }]);
    setSizes(prod.sizes || ["Free Size"]);
    setStockMap(prod.stock || {});
    setUploadedImages(prod.images || []);
    setIsOpen(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (uploadedImages.length === 0) {
      alert("Please upload at least 1 image.");
      return;
    }

    const prodId = editProduct ? editProduct.id : "MHY-PROD-" + Math.floor(100 + Math.random() * 900);
    const calculatedDiscount = originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;
    
    // Sum total stock
    let totalStock = 0;
    const finalStockMap = {};
    colors.forEach(c => {
      sizes.forEach(s => {
        const key = `${c.name}_${s}`;
        const qty = parseInt(stockMap[key]) || 0;
        finalStockMap[key] = qty;
        totalStock += qty;
      });
    });

    const productPayload = {
      id: prodId,
      name,
      description,
      category,
      fabric,
      occasions: selectedOccasions,
      tags: tagsInput.split(";").map(t => t.trim()).filter(t => t !== ""),
      brand: "Mohey",
      price: parseFloat(price),
      originalPrice: parseFloat(originalPrice),
      discount: calculatedDiscount,
      colors,
      sizes,
      stock: finalStockMap,
      totalStock,
      images: uploadedImages,
      status,
      gstApplicable,
      ratings: editProduct ? editProduct.ratings || 0 : 0,
      reviewsCount: editProduct ? editProduct.reviewsCount || 0 : 0,
      viewCount: editProduct ? editProduct.viewCount || 0 : 0,
      soldCount: editProduct ? editProduct.soldCount || 0 : 0,
      createdAt: editProduct ? editProduct.createdAt : new Date()
    };

    try {
      await setDoc(doc(db, "products", prodId), productPayload);
      loadProductsList();
      setIsOpen(false);
    } catch (err) {
      console.error("Failed to save product:", err);
      alert("Failed to save product details to Firestore.");
    }
  };

  const handleDeleteProduct = async (prodId) => {
    if (window.confirm("Are you sure you want to delete this product?")) {
      try {
        await deleteDoc(doc(db, "products", prodId));
        loadProductsList();
      } catch (err) {
        console.error("Delete failed:", err);
      }
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold font-heading text-slate-800 tracking-wider">PRODUCT CATALOG MANAGER</h1>
          <p className="text-xs text-slate-400 mt-0.5">Add, edit, bulk upload, and organize products</p>
        </div>

        <div className="flex space-x-3 w-full sm:w-auto">
          <button
            onClick={() => setIsBulkOpen(true)}
            className="flex-1 sm:flex-none border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2.5 rounded text-xs font-semibold uppercase tracking-wider flex items-center justify-center transition-colors"
          >
            <Upload size={14} className="mr-2" /> Bulk Upload
          </button>
          
          <button
            onClick={handleOpenNewForm}
            className="flex-1 sm:flex-none bg-primary hover:bg-primary-light text-cream px-4 py-2.5 rounded text-xs font-semibold uppercase tracking-wider flex items-center justify-center transition-all shadow"
          >
            <Plus size={14} className="mr-2" /> ADD PRODUCT
          </button>
        </div>
      </div>

      {/* Search Filter */}
      <div className="relative max-w-md">
        <input
          type="text"
          placeholder="Search by name, category, fabric..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-white border border-slate-200 rounded-lg pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:border-primary shadow-sm"
        />
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
      </div>

      {/* Products table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex h-[35vh] items-center justify-center">
            <Loader2 className="animate-spin text-primary mr-2" size={20} />
            <span className="text-xs text-slate-500 font-semibold tracking-wider">Loading products table...</span>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-16 text-xs text-slate-400 font-light italic">No items found matching the search criteria.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-cream border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider select-none">
                <tr>
                  <th className="p-4 w-16">Image</th>
                  <th className="p-4">Name</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Fabric</th>
                  <th className="p-4">Price</th>
                  <th className="p-4">Total Stock</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 w-28 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-light text-slate-600">
                {filteredProducts.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50/50">
                    <td className="p-4">
                      <img src={p.images[0]} alt={p.name} className="w-10 h-13 object-cover rounded border border-slate-200 bg-slate-50" />
                    </td>
                    <td className="p-4 font-semibold text-slate-800">{p.name}</td>
                    <td className="p-4">{p.category}</td>
                    <td className="p-4">{p.fabric}</td>
                    <td className="p-4 font-medium text-slate-900">₹{p.price.toLocaleString("en-IN")}</td>
                    <td className="p-4 font-mono font-semibold">{p.totalStock} units</td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                        p.status === "Published" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                      }`}>
                        {p.status || "Published"}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-center space-x-3.5">
                        <button
                          onClick={() => handleOpenEditForm(p)}
                          className="text-slate-400 hover:text-primary transition-colors"
                          title="Edit"
                        >
                          <Edit size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(p.id)}
                          className="text-slate-400 hover:text-red-500 transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================
          ADD/EDIT DIALOG FORM MODAL
         ======================================================== */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px]" onClick={() => setIsOpen(false)} />
          <div className="bg-white rounded-xl shadow-2xl border border-slate-100 max-w-4xl w-full h-[90vh] flex flex-col z-10 animate-scale-up">
            
            <div className="px-6 py-4 bg-cream border-b border-slate-100 flex justify-between items-center flex-shrink-0">
              <h3 className="text-sm font-bold text-slate-800 tracking-wider uppercase">
                {editProduct ? `Edit Saree: ${editProduct.id}` : "Create Saree Listing"}
              </h3>
              <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-slate-600 focus:outline-none">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="flex-1 overflow-y-auto p-6 space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Left Form: Metadata */}
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-700 uppercase">Product Name *</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Royal Crimson Kanjivaram Silk Saree"
                      className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none focus:border-primary"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-700 uppercase">Description (Rich Text) *</label>
                    <ReactQuill
                      theme="snow"
                      value={description}
                      onChange={setDescription}
                      className="bg-white text-xs h-36 mb-12"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-700 uppercase">Category *</label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none focus:border-primary"
                      >
                        {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-700 uppercase">Fabric *</label>
                      <select
                        value={fabric}
                        onChange={(e) => setFabric(e.target.value)}
                        className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none focus:border-primary"
                      >
                        {FABRICS.map(f => <option key={f} value={f}>{f}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-700 uppercase block">Occasions</label>
                    <div className="flex flex-wrap gap-2.5">
                      {OCCASIONS.map(occ => {
                        const isSel = selectedOccasions.includes(occ);
                        return (
                          <button
                            type="button"
                            key={occ}
                            onClick={() => {
                              setSelectedOccasions(prev =>
                                prev.includes(occ) ? prev.filter(o => o !== occ) : [...prev, occ]
                              );
                            }}
                            className={`px-3 py-1 border text-[10px] font-bold rounded uppercase ${
                              isSel ? "bg-primary border-primary text-cream" : "bg-white border-slate-200 text-slate-600"
                            }`}
                          >
                            {occ}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-700 uppercase">Tags (semicolon split)</label>
                    <input
                      type="text"
                      value={tagsInput}
                      onChange={(e) => setTagsInput(e.target.value)}
                      placeholder="Bridal; Crimson; Heavy Border; Zari"
                      className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-700 uppercase">Selling Price *</label>
                      <input
                        type="number"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none focus:border-primary"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-700 uppercase">Original Price (For discount)</label>
                      <input
                        type="number"
                        value={originalPrice}
                        onChange={(e) => setOriginalPrice(e.target.value)}
                        className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                </div>

                {/* Right Form: Images, Colors, Sizes & Stock */}
                <div className="space-y-5">
                  
                  {/* Images Upload */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-700 uppercase block">Product Images (Min 1, Preferred 4) *</label>
                    <div className="border border-dashed border-slate-300 rounded-lg p-5 text-center bg-cream hover:bg-slate-50 transition-colors relative cursor-pointer">
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        disabled={uploadingImages}
                      />
                      {uploadingImages ? (
                        <div className="flex items-center justify-center space-x-2 text-xs text-slate-500">
                          <Loader2 className="animate-spin text-primary" size={16} />
                          <span>Compressing and uploading...</span>
                        </div>
                      ) : (
                        <div className="space-y-1 text-slate-500">
                          <Upload size={20} className="mx-auto text-slate-400 mb-1" />
                          <p className="text-xs font-semibold">Upload Photo Files</p>
                          <p className="text-[10px] font-light">Drag & drop or click. Compress before uploading.</p>
                        </div>
                      )}
                    </div>

                    {/* Previews */}
                    {uploadedImages.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-2">
                        {uploadedImages.map((url, idx) => (
                          <div key={idx} className="relative w-12 h-16 rounded overflow-hidden border border-slate-200 group">
                            <img src={url} alt="upload preview" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => setUploadedImages(prev => prev.filter((_, i) => i !== idx))}
                              className="absolute inset-0 bg-red-600/80 text-cream text-[9px] font-bold flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              REMOVE
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Colors available */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] font-bold text-slate-700 uppercase">Available Colours</label>
                      <button
                        type="button"
                        onClick={() => setColors(prev => [...prev, { name: "New Color", code: "#000000" }])}
                        className="text-[10px] text-primary font-bold uppercase hover:underline"
                      >
                        + Add Color
                      </button>
                    </div>
                    <div className="space-y-2">
                      {colors.map((col, idx) => (
                        <div key={idx} className="flex items-center space-x-2.5 animate-fade-in">
                          <input
                            type="text"
                            value={col.name}
                            onChange={(e) => {
                              const updated = [...colors];
                              updated[idx].name = e.target.value;
                              setColors(updated);
                            }}
                            className="bg-cream border border-slate-200 rounded p-1.5 text-xs w-32 focus:outline-none"
                            placeholder="Color Name"
                          />
                          <input
                            type="color"
                            value={col.code}
                            onChange={(e) => {
                              const updated = [...colors];
                              updated[idx].code = e.target.value;
                              setColors(updated);
                            }}
                            className="w-8 h-8 rounded border border-slate-200 cursor-pointer p-0"
                          />
                          {colors.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setColors(prev => prev.filter((_, i) => i !== idx))}
                              className="text-slate-400 hover:text-red-500"
                            >
                              <X size={14} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Sizes available */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-700 uppercase block">Available Sizes</label>
                    <div className="flex flex-wrap gap-4 text-xs">
                      {AVAILABLE_SIZES.map(s => (
                        <label key={s} className="flex items-center cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={sizes.includes(s)}
                            onChange={(e) => {
                              if (e.target.checked) setSizes(prev => [...prev, s]);
                              else if (sizes.length > 1) setSizes(prev => prev.filter(size => size !== s));
                            }}
                            className="h-3.5 w-3.5 rounded border-slate-300 text-primary mr-1.5 focus:ring-primary"
                          />
                          {s}
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Stock mapping */}
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <label className="text-[10px] font-bold text-slate-700 uppercase block">Stock Quantities Per Option</label>
                    <div className="grid grid-cols-2 gap-3 max-h-40 overflow-y-auto p-1.5 bg-cream rounded border border-slate-200">
                      {colors.map(c =>
                        sizes.map(s => {
                          const key = `${c.name}_${s}`;
                          return (
                            <div key={key} className="flex items-center justify-between text-xs p-1">
                              <span className="font-medium text-slate-500 truncate mr-2">{c.name} ({s})</span>
                              <input
                                type="number"
                                value={stockMap[key] || 0}
                                onChange={(e) => {
                                  const updated = { ...stockMap };
                                  updated[key] = parseInt(e.target.value) || 0;
                                  setStockMap(updated);
                                }}
                                className="w-16 bg-white border border-slate-200 rounded p-1 text-center text-xs font-semibold"
                                min="0"
                              />
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-700 uppercase">Product Status</label>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="w-full bg-cream border border-slate-200 rounded p-2 text-xs focus:outline-none"
                      >
                        <option value="Published">Published</option>
                        <option value="Draft">Draft</option>
                        <option value="Featured">Featured</option>
                      </select>
                    </div>
                    
                    <div className="space-y-1 pt-5">
                      <label className="flex items-center text-xs text-slate-700 cursor-pointer select-none font-semibold uppercase">
                        <input
                          type="checkbox"
                          checked={gstApplicable}
                          onChange={(e) => setGstApplicable(e.target.checked)}
                          className="h-3.5 w-3.5 rounded text-primary focus:ring-primary mr-1.5"
                        />
                        GST Applicable (5%)
                      </label>
                    </div>
                  </div>

                </div>

              </div>

              {/* Action buttons */}
              <div className="border-t border-slate-200 pt-5 flex justify-end space-x-3.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="border border-slate-200 hover:bg-slate-50 text-slate-700 px-6 py-2.5 rounded text-xs font-semibold uppercase tracking-wider"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-primary hover:bg-primary-light text-cream px-8 py-2.5 rounded text-xs font-semibold uppercase tracking-wider transition-all"
                >
                  Save Product
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          BULK UPLOAD CSV MODAL DIALOG
         ======================================================== */}
      {isBulkOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px]" onClick={() => setIsBulkOpen(false)} />
          <div className="bg-white rounded-xl shadow-2xl border border-slate-100 max-w-md w-full p-6 z-10 animate-scale-up">
            
            <div className="flex justify-between items-center mb-5 border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-800 tracking-wider uppercase">
                Bulk Saree Uploader (CSV)
              </h3>
              <button onClick={() => setIsBulkOpen(false)} className="text-slate-400 hover:text-slate-600 focus:outline-none">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleBulkUploadSubmit} className="space-y-5">
              <div className="text-xs text-slate-500 font-light leading-relaxed">
                Add multiple product listings at once by uploading a formatted CSV file. Click below to download our template.
              </div>

              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="w-full border border-slate-200 hover:bg-slate-50 py-2.5 rounded text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center justify-center"
              >
                <Download size={14} className="mr-2" /> Download CSV Template
              </button>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-700 uppercase block">Select CSV File *</label>
                <input
                  type="file"
                  accept=".csv"
                  onChange={(e) => setBulkFile(e.target.files[0])}
                  className="w-full bg-cream border border-slate-200 rounded p-2 text-xs cursor-pointer text-slate-700"
                  required
                />
              </div>

              {bulkError && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded text-xs leading-relaxed max-h-24 overflow-y-auto font-light">
                  {bulkError}
                </div>
              )}

              {bulkSuccess && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 p-3 rounded text-xs font-semibold">
                  {bulkSuccess}
                </div>
              )}

              <button
                type="submit"
                disabled={bulkLoading || !bulkFile}
                className="w-full bg-primary hover:bg-primary-light text-cream py-3 rounded text-xs font-semibold tracking-wider uppercase transition-all shadow flex items-center justify-center"
              >
                {bulkLoading ? (
                  <>
                    <Loader2 className="animate-spin text-cream mr-2" size={14} />
                    UPLOADING & VALIDATING...
                  </>
                ) : "START UPLOAD"}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
