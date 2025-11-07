// Danh sách các host mà extension hoạt động
const AI_HOSTS = [
  "chat.openai.com",
  "gemini.google.com",
  "claude.ai",
  "www.perplexity.ai",
];

/**
 * Kiểm tra xem URL có thuộc danh sách các trang AI không.
 * @param {string} url - URL của tab.
 * @returns {boolean}
 */
function isAIAssistantTab(url) {
  try {
    const hostname = new URL(url).hostname;
    return AI_HOSTS.some((host) => hostname.includes(host));
  } catch (e) {
    return false;
  }
}

/**
 * Gửi thông điệp đến content script để yêu cầu tải lại UI/Settings.
 * @param {number} tabId - ID của tab để gửi thông điệp.
 */
function requestUILoad(tabId) {
  // Thông điệp này sẽ kích hoạt content.js (hàm loadSettingsAndRender)
  chrome.tabs.sendMessage(tabId, { action: "requestUILoad" }, (response) => {
    if (chrome.runtime.lastError) {
      // Có thể xảy ra nếu content script chưa được tải
      // console.log("Error sending message:", chrome.runtime.lastError.message);
    }
  });
}

// -----------------------------------------------------
// LẮNG NGHE SỰ KIỆN TRÌNH DUYỆT
// -----------------------------------------------------

// 1. Lắng nghe khi người dùng chuyển đổi giữa các tab (tab thay đổi trạng thái "active")
chrome.tabs.onActivated.addListener((activeInfo) => {
  chrome.tabs.get(activeInfo.tabId, (tab) => {
    if (tab && isAIAssistantTab(tab.url)) {
      console.log(`Tab activated: ${tab.url}. Requesting UI load.`);
      // Chuyển tab, cần load lại
      requestUILoad(tab.id);
    }
  });
});

// 2. Lắng nghe khi một tab được cập nhật (ví dụ: từ trạng thái loading sang complete, hoặc URL thay đổi)
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  // Chỉ quan tâm đến sự kiện tải trang hoàn tất
  if (changeInfo.status === "complete" && isAIAssistantTab(tab.url)) {
    console.log(`Tab updated and complete: ${tab.url}. Requesting UI load.`);
    // Tải lại trang, cần load lại
    requestUILoad(tabId);
  }
});
