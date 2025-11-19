console.log("FinSec Background Service Worker loaded.");

// --- Message Routing ---
// A more structured router for incoming messages.
const messageRouter = {};

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const handler = messageRouter[message.action];
  if (handler) {
    handler(message, sender, sendResponse).catch(error => {
      console.error(`Error in message handler for '${message.action}':`, error);
      sendResponse({ status: "error", error: error.message });
    });
    return true; // Indicates an asynchronous response.
  } else {
    console.warn("Unknown message action:", message.action);
  }
});

// Example: Handle extension installation/update
chrome.runtime.onInstalled.addListener(() => {
  console.log("FinSec extension installed or updated.");
});

// Example function to notify popup or create a system notification
async function notifyFrontendOfPaymentStatus(transactionId, statusData) {
  // This function would be called by a push from the backend (e.g., WebSocket listener)
  // For now, we simulate it being called after a direct payment.
  const message = { action: "paymentStatusUpdate", data: { transactionId, ...statusData } };

  // Try to send to popup
  chrome.runtime.sendMessage(message).catch(e => {
    // If popup is not open, it will error. We can then show a notification.
    console.log("Popup not open. Sending a system notification.");
    chrome.notifications.create(transactionId, {
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: `Payment ${statusData.status}`,
      message: statusData.message || `Your payment has completed with status: ${statusData.status}.`
    });
  });
}
