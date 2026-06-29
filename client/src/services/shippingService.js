/**
 * Mohey Shipping Integration Service (Stubs)
 * 
 * Future Integration Guide:
 * - Shiprocket: 
 *   1. Authenticate with Shiprocket API to get a JWT token.
 *   2. Use POST `/v1/external/shipments/create/forward-order` to book the shipment.
 *   3. Use POST `/v1/external/courier/generate/label` to retrieve the PDF label url.
 *   4. Use GET `/v1/external/courier/track/awb/:awb_code` to query courier status.
 * - Delhivery:
 *   1. Use POST `/api/v1/packages/json/` to create a package.
 *   2. Use GET `/api/v1/packages/track/` to fetch tracking metrics.
 */

export const generateLabel = async (orderId) => {
  console.log(`Shipping API Triggered: Generating shipping label for order ${orderId}`);
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        success: true,
        awb: "AWB" + Math.floor(100000000 + Math.random() * 900000000),
        courier: "Delhivery Surface",
        labelUrl: "https://example.com/mock-shipping-label.pdf"
      });
    }, 1000);
  });
};

export const getTracking = async (trackingId) => {
  console.log(`Shipping API Triggered: Querying tracking info for ${trackingId}`);
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        success: true,
        trackingId,
        status: "In Transit",
        carrier: "Delhivery",
        estimatedDelivery: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toDateString(),
        activities: [
          { time: new Date().toISOString(), location: "Hub Bengaluru", detail: "Package sorted and dispatched" },
          { time: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(), location: "Warehouse Bengaluru", detail: "Shipment picked up by courier" }
        ]
      });
    }, 1000);
  });
};

export const cancelShipment = async (shipmentId) => {
  console.log(`Shipping API Triggered: Cancelling shipment ${shipmentId}`);
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({ success: true, message: "Shipment cancelled successfully in courier panel." });
    }, 1000);
  });
};
