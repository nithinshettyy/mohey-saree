/**
 * Mohey Payment Integration Service (Stubs)
 * 
 * Future Integration Guide:
 * - For Razorpay: Install 'razorpay-js' on frontend, make a call to your backend
 *   to create a Razorpay Order ID, then open the Razorpay Checkout Modal.
 * - For PhonePe/Cashfree: Redirect the user to the gateway checkout URL generated
 *   by your backend API, then receive status updates via webhooks.
 */

const razorpayHandler = async (orderData) => {
  console.log("Payment Triggered: Razorpay payment gateway active", orderData);
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({ success: true, transactionId: "TXN_RZP_" + Math.random().toString(36).substring(7).toUpperCase() });
    }, 1500);
  });
};

const cashfreeHandler = async (orderData) => {
  console.log("Payment Triggered: Cashfree payment gateway active", orderData);
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({ success: true, transactionId: "TXN_CF_" + Math.random().toString(36).substring(7).toUpperCase() });
    }, 1500);
  });
};

const phonepeHandler = async (orderData) => {
  console.log("Payment Triggered: PhonePe payment gateway active", orderData);
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({ success: true, transactionId: "TXN_PPE_" + Math.random().toString(36).substring(7).toUpperCase() });
    }, 1500);
  });
};

const codHandler = async (orderData) => {
  console.log("Payment Triggered: COD chosen, skipping online gateways", orderData);
  return Promise.resolve({ success: true, transactionId: "COD_ORDER" });
};

const paymentProviders = {
  razorpay: razorpayHandler,
  cashfree: cashfreeHandler,
  phonepe: phonepeHandler,
  cod: codHandler
};

export const initiatePayment = (provider, orderData) => {
  const handler = paymentProviders[provider];
  if (!handler) {
    throw new Error(`Unsupported payment provider: ${provider}`);
  }
  return handler(orderData);
};
