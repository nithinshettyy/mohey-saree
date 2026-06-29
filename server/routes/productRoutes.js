import express from "express";
import { db } from "../config/firebase.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { verifyAdmin } from "../middleware/adminMiddleware.js";

const router = express.Router();

// Bulk Upload Products (CSV Parsing)
router.post("/bulk-upload", verifyToken, verifyAdmin, async (req, res) => {
  const { csvData } = req.body;

  if (!csvData) {
    return res.status(400).json({ message: "No CSV data provided." });
  }

  try {
    if (!db) {
      return res.status(500).json({ message: "Database not initialized." });
    }

    // Split rows, handle potential Windows carriage returns
    const rows = csvData.split(/\r?\n/).filter(row => row.trim() !== "");
    if (rows.length < 2) {
      return res.status(400).json({ message: "CSV contains no data rows." });
    }

    // Simple CSV parser ignoring commas in quotes
    const parseCSVRow = (text) => {
      const result = [];
      let inQuotes = false;
      let token = "";
      for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === "," && !inQuotes) {
          result.push(token.trim().replace(/^"|"$/g, ''));
          token = "";
        } else {
          token += char;
        }
      }
      result.push(token.trim().replace(/^"|"$/g, ''));
      return result;
    };

    const headers = parseCSVRow(rows[0]);
    const productsToInsert = [];
    const errors = [];

    for (let i = 1; i < rows.length; i++) {
      const values = parseCSVRow(rows[i]);
      if (values.length < headers.length) {
        errors.push(`Row ${i + 1}: Insufficient columns.`);
        continue;
      }

      // Map values to header keys
      const item = {};
      headers.forEach((header, idx) => {
        item[header.trim()] = values[idx];
      });

      // Validations
      if (!item.name || !item.price || !item.category || !item.fabric) {
        errors.push(`Row ${i + 1}: Missing required fields (name, price, category, fabric).`);
        continue;
      }

      const price = parseFloat(item.price);
      const originalPrice = item.originalPrice ? parseFloat(item.originalPrice) : price;
      const totalStock = item.totalStock ? parseInt(item.totalStock) : 10;

      if (isNaN(price)) {
        errors.push(`Row ${i + 1}: Invalid price.`);
        continue;
      }

      // Default tags, occasions, colors, sizes
      const occasions = item.occasions ? item.occasions.split(";").map(o => o.trim()) : ["Festival"];
      const tags = item.tags ? item.tags.split(";").map(t => t.trim()) : [];
      const colors = item.colors 
        ? item.colors.split(";").map(c => {
            const parts = c.split(":");
            return { name: parts[0]?.trim() || "Default", code: parts[1]?.trim() || "#7B1C2E" };
          })
        : [{ name: "Maroon", code: "#7B1C2E" }];
      const sizes = item.sizes ? item.sizes.split(";").map(s => s.trim()) : ["Free Size"];
      
      // Stock map
      const stockMap = {};
      colors.forEach(col => {
        sizes.forEach(sz => {
          stockMap[`${col.name}_${sz}`] = Math.ceil(totalStock / (colors.length * sizes.length));
        });
      });

      const product = {
        name: item.name,
        description: item.description || "Premium designer saree from Mohey Silks",
        category: item.category,
        fabric: item.fabric,
        occasions: occasions,
        tags: tags,
        brand: item.brand || "Mohey",
        price: price,
        originalPrice: originalPrice,
        discount: originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0,
        colors: colors,
        sizes: sizes,
        images: item.images ? item.images.split(";").map(img => img.trim()) : [],
        stock: stockMap,
        totalStock: totalStock,
        status: item.status || "Published",
        gstApplicable: item.gstApplicable === "true" || item.gstApplicable === "1",
        ratings: 0,
        reviewsCount: 0,
        viewCount: 0,
        soldCount: 0,
        createdAt: new Date()
      };

      productsToInsert.push(product);
    }

    if (errors.length > 0) {
      return res.status(400).json({ message: "Bulk upload parsing failed.", errors });
    }

    // Batch insert to Firestore
    const batch = db.batch();
    productsToInsert.forEach(prod => {
      const docRef = db.collection("products").doc();
      batch.set(docRef, prod);
    });

    await batch.commit();

    // Log admin notification for bulk upload
    await db.collection("notifications").add({
      userId: "admin",
      title: "Bulk Products Uploaded",
      message: `Successfully uploaded ${productsToInsert.length} products via CSV.`,
      type: "Stock",
      isRead: false,
      createdAt: new Date()
    });

    res.status(200).json({ message: `Successfully uploaded ${productsToInsert.length} products.` });
  } catch (error) {
    console.error("Bulk upload error:", error);
    res.status(500).json({ message: "Bulk upload failed on server.", error: error.message });
  }
});

export default router;
