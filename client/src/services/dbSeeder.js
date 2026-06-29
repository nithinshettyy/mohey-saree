import { db } from "./firebase";
import { collection, doc, getDocs, writeBatch, setDoc } from "firebase/firestore";

const MOCK_PRODUCTS = [
  {
    id: "MHY-PROD-001",
    name: "Royal Crimson Kanjivaram Silk Saree",
    description: "<p>An exquisite crimson Kanjivaram silk saree adorned with intricate gold zari brocade, perfect for weddings and heritage celebrations. Features a grand pallu and includes matching blouse material.</p>",
    category: "Silk",
    fabric: "Kanjivaram",
    occasions: ["Wedding", "Festival"],
    tags: ["Crimson", "Royal", "Zari", "Bridal"],
    brand: "Mohey",
    price: 8499,
    originalPrice: 10499,
    discount: 19,
    colors: [
      { name: "Royal Crimson", code: "#7B1C2E" },
      { name: "Emerald Green", code: "#0B4C35" }
    ],
    sizes: ["Free Size"],
    images: [
      "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80",
      "https://images.unsplash.com/photo-1610030469668-93535c17b6b3?auto=format&fit=crop&w=600&q=80",
      "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=600&q=80",
      "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=600&q=80"
    ],
    stock: {
      "Royal Crimson_Free Size": 8,
      "Emerald Green_Free Size": 4
    },
    totalStock: 12,
    status: "Published",
    gstApplicable: true,
    viewCount: 245,
    soldCount: 15,
    ratings: 4.8,
    reviewsCount: 5,
    createdAt: new Date()
  },
  {
    id: "MHY-PROD-002",
    name: "Golden Aura Banarasi Brocade Saree",
    description: "<p>Handcrafted in Varanasi, this luxurious Banarasi silk saree features a stunning gold border, heavy jaal work across the body, and a classical designer pallu.</p>",
    category: "Silk",
    fabric: "Banarasi",
    occasions: ["Wedding", "Festival", "Party"],
    tags: ["Gold", "Banarasi", "Brocade", "Luxury"],
    brand: "Mohey",
    price: 12500,
    originalPrice: 15000,
    discount: 16,
    colors: [
      { name: "Mustard Gold", code: "#C9A84C" },
      { name: "Magenta Rose", code: "#9E2D42" }
    ],
    sizes: ["Free Size"],
    images: [
      "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=600&q=80",
      "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80",
      "https://images.unsplash.com/photo-1610030469668-93535c17b6b3?auto=format&fit=crop&w=600&q=80",
      "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=600&q=80"
    ],
    stock: {
      "Mustard Gold_Free Size": 3,
      "Magenta Rose_Free Size": 5
    },
    totalStock: 8,
    status: "Published",
    gstApplicable: true,
    viewCount: 189,
    soldCount: 9,
    ratings: 4.7,
    reviewsCount: 3,
    createdAt: new Date()
  },
  {
    id: "MHY-PROD-003",
    name: "Pastel Meadow Chanderi Saree",
    description: "<p>A lightweight, semi-transparent Chanderi cotton-silk saree woven with soft pastel floral motifs and a delicate gold-threaded border. Beautiful choice for casual and office wear.</p>",
    category: "Cotton",
    fabric: "Chanderi",
    occasions: ["Casual", "Office", "Festival"],
    tags: ["Pastel", "Chanderi", "Floral", "Lightweight"],
    brand: "Mohey",
    price: 3499,
    originalPrice: 4200,
    discount: 16,
    colors: [
      { name: "Mint Green", code: "#A7F3D0" },
      { name: "Peach Pink", code: "#FDE2E4" }
    ],
    sizes: ["Free Size"],
    images: [
      "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=600&q=80",
      "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80",
      "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=600&q=80",
      "https://images.unsplash.com/photo-1610030469668-93535c17b6b3?auto=format&fit=crop&w=600&q=80"
    ],
    stock: {
      "Mint Green_Free Size": 12,
      "Peach Pink_Free Size": 9
    },
    totalStock: 21,
    status: "Published",
    gstApplicable: true,
    viewCount: 312,
    soldCount: 22,
    ratings: 4.5,
    reviewsCount: 6,
    createdAt: new Date()
  },
  {
    id: "MHY-PROD-004",
    name: "Amber Sunset Georgette Saree",
    description: "<p>Stunning designer georgette saree featuring an elegant drape, sequential mirror work borders, and a vibrant dual-tone amber-orange fade. Perfect for evening parties.</p>",
    category: "Georgette",
    fabric: "Silk",
    occasions: ["Party", "Festival"],
    tags: ["Orange", "Mirrorwork", "Evening", "Partywear"],
    brand: "Mohey",
    price: 4999,
    originalPrice: 6500,
    discount: 23,
    colors: [
      { name: "Sunset Amber", code: "#F97316" },
      { name: "Cherry Wine", code: "#9E2D42" }
    ],
    sizes: ["Free Size"],
    images: [
      "https://images.unsplash.com/photo-1610030469668-93535c17b6b3?auto=format&fit=crop&w=600&q=80",
      "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80",
      "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=600&q=80",
      "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=600&q=80"
    ],
    stock: {
      "Sunset Amber_Free Size": 15,
      "Cherry Wine_Free Size": 0 // Out of stock color combination test
    },
    totalStock: 15,
    status: "Published",
    gstApplicable: true,
    viewCount: 144,
    soldCount: 8,
    ratings: 4.6,
    reviewsCount: 2,
    createdAt: new Date()
  }
];

const MOCK_CATEGORIES = [
  { id: "cat-silk", name: "Silk", image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=300&q=80", order: 1 },
  { id: "cat-cotton", name: "Cotton", image: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=300&q=80", order: 2 },
  { id: "cat-georgette", name: "Georgette", image: "https://images.unsplash.com/photo-1610030469668-93535c17b6b3?auto=format&fit=crop&w=300&q=80", order: 3 },
  { id: "cat-designer", name: "Designer", image: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=300&q=80", order: 4 }
];

const MOCK_COUPONS = [
  { id: "FIRST10", code: "FIRST10", type: "percentage", value: 10, minOrderValue: 1000, expiryDate: "2027-12-31", usageLimit: 1000, usageCount: 0, isActive: true },
  { id: "FESTIVE20", code: "FESTIVE20", type: "percentage", value: 20, minOrderValue: 2000, expiryDate: "2027-12-31", usageLimit: 500, usageCount: 0, isActive: true },
  { id: "WELCOME15", code: "WELCOME15", type: "percentage", value: 15, minOrderValue: 1500, expiryDate: "2027-12-31", usageLimit: 800, usageCount: 0, isActive: true }
];

export const seedDatabase = async () => {
  try {
    const productsSnap = await getDocs(collection(db, "products"));
    if (!productsSnap.empty) {
      console.log("Database already seeded with products.");
      return { success: true, message: "Database already seeded." };
    }

    const batch = writeBatch(db);

    // Seed Categories
    MOCK_CATEGORIES.forEach((cat) => {
      const docRef = doc(db, "categories", cat.id);
      batch.set(docRef, cat);
    });

    // Seed Coupons
    MOCK_COUPONS.forEach((c) => {
      const docRef = doc(db, "coupons", c.id);
      batch.set(docRef, c);
    });

    // Seed Products
    MOCK_PRODUCTS.forEach((prod) => {
      const docRef = doc(db, "products", prod.id);
      batch.set(docRef, prod);
    });

    // Seed default settings
    const settingsRef = doc(db, "settings", "global");
    batch.set(settingsRef, {
      storeName: "Mohey",
      storeLogo: "",
      contactEmail: "support@mohey.com",
      whatsAppNumber: "+919876543210",
      socialLinks: { facebook: "", instagram: "", twitter: "" },
      returnPolicy: "Items can be returned within 7 days of delivery. Must be unused, unwashed and in original packaging.",
      deliveryCharges: { freeAbove: 2500, flatRate: 150 },
      gstPercentage: 5,
      updatedAt: new Date()
    });

    await batch.commit();
    console.log("Database successfully seeded!");
    return { success: true, message: "Seeding complete." };
  } catch (error) {
    console.error("Database seeding failed:", error);
    return { success: false, error };
  }
};
