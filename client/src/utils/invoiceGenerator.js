import { jsPDF } from "jspdf";
import "jspdf-autotable";

export const generateInvoicePDF = (order) => {
  const doc = new jsPDF();

  // Header Banner
  doc.setFillColor(123, 28, 46); // Primary deep maroon
  doc.rect(0, 0, 210, 40, "F");

  // Logo & Header text
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("MOHEY SILKS", 15, 25);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("Premium Saree E-Commerce", 15, 32);

  doc.setFontSize(18);
  doc.text("INVOICE", 150, 25);

  // Invoice Details
  doc.setTextColor(50, 50, 50);
  doc.setFontSize(10);
  doc.text(`Invoice No: INV-${order.id}`, 15, 55);
  const orderDate = order.createdAt?.seconds 
    ? new Date(order.createdAt.seconds * 1000) 
    : new Date(order.createdAt);
  doc.text(`Order Date: ${orderDate.toLocaleDateString('en-IN')}`, 15, 62);
  doc.text(`Payment Status: ${order.paymentStatus}`, 15, 69);
  doc.text(`Payment Method: ${order.paymentMethod}`, 15, 76);

  // Delivery Address
  doc.setFont("helvetica", "bold");
  doc.text("Delivery Address:", 120, 55);
  doc.setFont("helvetica", "normal");
  const addr = order.shippingAddress;
  doc.text(addr.name || "", 120, 62);
  doc.text(addr.addressLine1 || "", 120, 69);
  if (addr.addressLine2) {
    doc.text(addr.addressLine2, 120, 76);
  }
  doc.text(`${addr.city}, ${addr.state} - ${addr.postalCode}`, 120, 83);
  doc.text(`Phone: ${addr.phone || ""}`, 120, 90);

  // Product Items Table
  const tableColumn = ["Item", "Color", "Size", "Qty", "Price", "Total"];
  const tableRows = [];

  order.items.forEach(item => {
    const itemData = [
      item.name,
      item.color,
      item.size,
      item.quantity,
      `INR ${item.price.toFixed(2)}`,
      `INR ${(item.price * item.quantity).toFixed(2)}`
    ];
    tableRows.push(itemData);
  });

  doc.autoTable({
    startY: 100,
    head: [tableColumn],
    body: tableRows,
    theme: "striped",
    headStyles: { fillColor: [123, 28, 46], textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [250, 248, 245] },
    margin: { left: 15, right: 15 }
  });

  // Calculate coordinates for summary box
  let lastY = doc.lastAutoTable.finalY + 10;
  
  doc.setFont("helvetica", "normal");
  doc.text(`Subtotal:`, 130, lastY);
  doc.text(`INR ${(order.subtotal || 0).toFixed(2)}`, 170, lastY);

  if (order.discountAmount > 0) {
    lastY += 7;
    doc.text(`Discount:`, 130, lastY);
    doc.text(`- INR ${(order.discountAmount || 0).toFixed(2)}`, 170, lastY);
  }

  lastY += 7;
  doc.text(`GST (5%):`, 130, lastY);
  doc.text(`INR ${(order.gstAmount || 0).toFixed(2)}`, 170, lastY);

  lastY += 7;
  doc.text(`Delivery Charge:`, 130, lastY);
  doc.text(`INR ${(order.deliveryCharges || 0).toFixed(2)}`, 170, lastY);

  lastY += 8;
  doc.setLineWidth(0.3);
  doc.line(125, lastY - 4, 195, lastY - 4);
  doc.setFont("helvetica", "bold");
  doc.text(`Grand Total:`, 130, lastY);
  doc.text(`INR ${(order.totalAmount || 0).toFixed(2)}`, 170, lastY);

  // Footer notes
  doc.setFont("helvetica", "italic");
  doc.setFontSize(9);
  doc.text("Thank you for shopping at Mohey!", 15, lastY + 20);

  // Trigger Save/Download
  doc.save(`Invoice_Mohey_${order.id}.pdf`);
};
