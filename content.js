// Selector configurations for different platforms
const SELECTORS = {
  "chat.openai.com": {
    userMessage: '[data-message-author-role="user"]',
    scrollContainer: "main",
  },
  "chatgpt.com": {
    userMessage: '[data-message-author-role="user"]',
    scrollContainer: "main",
  },
  "claude.ai": {
    userMessage: ".font-user-message",
    scrollContainer: "main",
  },
  "gemini.google.com": {
    userMessage: ".query-content, .user-query",
    scrollContainer: "main",
  },
  "poe.com": {
    userMessage: '[class*="ChatMessage_rightSideMessageWrapper"]',
    scrollContainer: "main",
  },
  "www.perplexity.ai": {
    userMessage: '[class*="UserQuery"]',
    scrollContainer: "main",
  },
};

let userMessages = [];
let currentIndex = -1;
let settings = null;
let buttonsContainer = null;
let timelineContainer = null;
let lastUrl = window.location.href;
let lastMessageCount = 0;

// Get hostname
const hostname = window.location.hostname;
const selectorConfig = SELECTORS[hostname];

// Load settings from chrome.storage
async function loadSettings() {
  try {
    const result = await chrome.storage.sync.get(["chatNavSettings"]);
    if (result.chatNavSettings) {
      settings = result.chatNavSettings;
    } else {
      // Set default settings
      settings = {
        mode: "buttons",
        buttons: {
          right: 20,
          bottom: 50,
          size: 44,
          opacity: 90,
          bgColor: "#2563eb",
          bgOpacity: 95,
          iconColor: "#ffffff",
          iconOpacity: 100,
        },
        timeline: {
          right: 40,
          height: 60,
          trackWidth: 3,
          dotSize: 12,
          trackColor: "#cbd5e1",
          trackOpacity: 60,
          dotColor: "#2563eb",
          dotOpacity: 90,
        },
      };
      // Save default settings
      await chrome.storage.sync.set({ chatNavSettings: settings });
    }
  } catch (e) {}
}

// Hex to RGBA
function hexToRgba(hex, opacity) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity / 100})`;
}

// Find user messages with multiple selector attempts
function findUserMessages() {
  if (!selectorConfig) return [];

  let messages = [];

  // Try the primary selector
  const selectors = selectorConfig.userMessage.split(",").map((s) => s.trim());

  for (const selector of selectors) {
    messages = Array.from(document.querySelectorAll(selector));
    if (messages.length > 0) break;
  }

  // If no messages found, try common fallback selectors
  if (messages.length === 0) {
    const fallbackSelectors = [
      '[data-turn="user"]',
      '[class*="user-message"]',
      '[class*="UserMessage"]',
      '[class*="human"]',
      ".font-user-message",
      '[class*="query"]',
    ];

    for (const selector of fallbackSelectors) {
      try {
        messages = Array.from(document.querySelectorAll(selector));
        if (messages.length > 0) {
          break;
        }
      } catch (e) {
        // Skip invalid selectors
      }
    }
  }

  // Filter visible messages
  const visibleMessages = messages.filter((msg) => {
    const rect = msg.getBoundingClientRect();
    const computed = window.getComputedStyle(msg);
    return (
      rect.height > 0 &&
      rect.width > 0 &&
      computed.display !== "none" &&
      computed.visibility !== "hidden"
    );
  });
  return visibleMessages;
}

// Get scroll container
function getScrollContainer() {
  const containerSelector = selectorConfig?.scrollContainer || "main";
  const container = document.querySelector(containerSelector);

  // If no container found or it's not scrollable, use window
  if (!container || container.scrollHeight <= container.clientHeight) {
    return window;
  }

  return container;
}

// Smooth scroll to element
function smoothScrollTo(element) {
  if (!element) {
    return;
  }

  const scrollContainer = getScrollContainer();
  const elementRect = element.getBoundingClientRect();

  // Calculate scroll position
  let scrollTop;

  // if (scrollContainer === window) {
  //   // Scrolling the window
  //   const absoluteElementTop = elementRect.top + window.pageYOffset;
  //   scrollTop =
  //     absoluteElementTop - window.innerHeight / 2 + elementRect.height / 2;

  //   scrollContainer.scrollIntoView({
  //     top: scrollTop,
  //     behavior: "smooth",
  //   });
  // } else {
  //   // Scrolling a container
  //   const containerRect = scrollContainer.getBoundingClientRect();
  //   const relativeTop = elementRect.top - containerRect.top;
  //   scrollTop =
  //     scrollContainer.scrollTop +
  //     relativeTop -
  //     scrollContainer.clientHeight / 2 +
  //     elementRect.height / 2;

  //   scrollContainer.scrollIntoView({
  //     top: scrollTop,
  //     behavior: "smooth",
  //     block: "center",
  //   });
  // }
  element.scrollIntoView({
    behavior: "smooth",
    block: "center",
  });

  // Highlight animation
  setTimeout(() => {
    element.style.transition = "background-color 0.5s";
    const originalBg = element.style.backgroundColor;
    element.style.backgroundColor = "rgba(37, 99, 235, 0.15)";

    setTimeout(() => {
      element.style.backgroundColor = originalBg;
    }, 1000);
  }, 300);
}

// Navigate to message
function navigateToMessage(index) {
  if (index < 0 || index >= userMessages.length) {
    return;
  }

  if (!userMessages[index]) {
    return;
  }

  currentIndex = index;
  smoothScrollTo(userMessages[index]);
  updateButtonsState();
  updateTimelineState();
}

// Update buttons state
function updateButtonsState() {
  if (!buttonsContainer) return;

  const buttons = buttonsContainer.querySelectorAll(".nav-btn");
  if (buttons.length < 4) return;

  buttons[0].disabled = currentIndex <= 0;
  buttons[1].disabled = currentIndex <= 0;
  buttons[2].disabled = currentIndex >= userMessages.length - 1;
  buttons[3].disabled = currentIndex >= userMessages.length - 1;
}

// Update timeline state
function updateTimelineState() {
  if (!timelineContainer) return;

  const dots = timelineContainer.querySelectorAll(".timeline-dot");
  dots.forEach((dot, i) => {
    if (i === currentIndex) {
      dot.classList.add("active");
    } else {
      dot.classList.remove("active");
    }
  });
}

// Create navigation buttons
function createNavigationButtons() {
  if (!settings) return;

  const container = document.createElement("div");
  container.id = "chat-nav-buttons";
  container.className = "chat-nav-buttons";

  const buttons = [
    { icon: "⤒", action: () => navigateToMessage(0), title: "First message" },
    {
      icon: "⇡",
      action: () => navigateToMessage(Math.max(0, currentIndex - 1)),
      title: "Previous message",
    },
    {
      icon: "⇣",
      action: () =>
        navigateToMessage(Math.min(userMessages.length - 1, currentIndex + 1)),
      title: "Next message",
    },
    {
      icon: "⤓",
      action: () => navigateToMessage(userMessages.length - 1),
      title: "Last message",
    },
  ];

  buttons.forEach((btn, index) => {
    const button = document.createElement("button");
    button.className = "nav-btn";
    button.innerHTML = btn.icon;
    button.title = btn.title;
    button.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      btn.action();
    });
    container.appendChild(button);
  });

  document.body.appendChild(container);
  buttonsContainer = container;
  updateButtonsStyle();
  updateButtonsState();
}

// Update buttons style
function updateButtonsStyle() {
  if (!buttonsContainer || !settings) return;

  const s = settings.buttons;
  buttonsContainer.style.right = s.right + "px";
  buttonsContainer.style.bottom = s.bottom + "%";
  buttonsContainer.style.opacity = s.opacity / 100;

  const buttons = buttonsContainer.querySelectorAll(".nav-btn");
  buttons.forEach((btn) => {
    btn.style.width = s.size + "px";
    btn.style.height = s.size + "px";
    btn.style.background = hexToRgba(s.bgColor, s.bgOpacity);
    btn.style.color = hexToRgba(s.iconColor, s.iconOpacity);
    btn.style.fontSize = s.size * 0.4 + "px";
  });
}

// Create timeline
function createTimeline() {
  if (!settings) return;

  const container = document.createElement("div");
  container.id = "chat-nav-timeline";
  container.className = "chat-nav-timeline";

  const track = document.createElement("div");
  track.className = "timeline-track";
  container.appendChild(track);

  userMessages.forEach((msg, index) => {
    const dot = document.createElement("div");
    dot.className = "timeline-dot";
    dot.dataset.index = index;

    // Get message preview
    const text = msg.textContent.trim();
    const preview = text.substring(0, 30) + (text.length > 30 ? "..." : "");

    // Create tooltip
    const tooltip = document.createElement("div");
    tooltip.className = "timeline-tooltip";
    tooltip.textContent = preview;
    dot.appendChild(tooltip);

    // Position dot
    const position =
      userMessages.length > 1 ? (index / (userMessages.length - 1)) * 100 : 50;
    dot.style.top = position + "%";

    dot.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      navigateToMessage(index);
    });

    container.appendChild(dot);
  });

  document.body.appendChild(container);
  timelineContainer = container;
  updateTimelineStyle();
  updateTimelineState();
}

// Update timeline style
function updateTimelineStyle() {
  if (!timelineContainer || !settings) return;

  const s = settings.timeline;
  timelineContainer.style.right = s.right + "px";
  timelineContainer.style.height = s.height + "%";

  const track = timelineContainer.querySelector(".timeline-track");
  if (track) {
    track.style.width = s.trackWidth + "px";
    track.style.background = hexToRgba(s.trackColor, s.trackOpacity);
  }

  const dots = timelineContainer.querySelectorAll(".timeline-dot");
  dots.forEach((dot) => {
    dot.style.width = s.dotSize + "px";
    dot.style.height = s.dotSize + "px";
    dot.style.background = hexToRgba(s.dotColor, s.dotOpacity);
  });
}

// Remove all UI elements
function removeAllUI() {
  if (buttonsContainer) {
    buttonsContainer.remove();
    buttonsContainer = null;
  }
  if (timelineContainer) {
    timelineContainer.remove();
    timelineContainer = null;
  }
}

// Initialize
async function initialize(reloadSetting = false) {
  // Load settings if not already loaded
  if (!settings || reloadSetting) {
    await loadSettings();
  }

  userMessages = findUserMessages();

  if (userMessages.length === 0) {
    removeAllUI();
    return;
  }
  lastMessageCount = userMessages.length;

  // Find current message based on scroll position
  const scrollContainer = getScrollContainer();
  const scrollPosition =
    scrollContainer === window
      ? window.scrollY + window.innerHeight / 2
      : scrollContainer.scrollTop + scrollContainer.clientHeight / 2;

  currentIndex = 0;

  for (let i = 0; i < userMessages.length; i++) {
    const rect = userMessages[i].getBoundingClientRect();
    const elementPosition =
      scrollContainer === window
        ? rect.top + window.scrollY
        : rect.top + scrollContainer.scrollTop;

    if (elementPosition <= scrollPosition) {
      currentIndex = i;
    } else {
      break;
    }
  }

  // Remove any existing UI
  removeAllUI();

  // Create UI based on mode
  if (settings.mode === "buttons") {
    createNavigationButtons();
  } else if (settings.mode === "timeline") {
    createTimeline();
  }
}

// Check for URL changes (chat switching)
function checkUrlChange() {
  const currentUrl = window.location.href;
  if (currentUrl !== lastUrl) {
    lastUrl = currentUrl;
    lastMessageCount = 0;
    removeAllUI();
    setTimeout(() => {
      initialize();
    }, 1500);
  }
}

// Monitor URL changes every second
setInterval(checkUrlChange, 1000);

// Reinitialize on content changes
let reinitTimeout;
const observer = new MutationObserver(() => {
  clearTimeout(reinitTimeout);
  reinitTimeout = setTimeout(() => {
    const newMessages = findUserMessages();
    if (newMessages.length !== lastMessageCount && newMessages.length > 0) {
      initialize();
    }
  }, 1000);
});

// Listen for settings updates from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "updateSettings") {
    settings = request.settings;

    // Remove old UI and recreate based on new mode
    removeAllUI();

    if (userMessages.length > 0) {
      if (settings.mode === "buttons") {
        createNavigationButtons();
      } else if (settings.mode === "timeline") {
        createTimeline();
      }
    }
  } else if (request.action === "requestUILoad") {
    removeAllUI();
    setTimeout(() => {
      initialize(true);
    }, 100);
    if (userMessages.length > 0) {
      if (settings.mode === "buttons") {
        createNavigationButtons();
      } else if (settings.mode === "timeline") {
        createTimeline();
      }
    }
  }
});

// Start observing
if (selectorConfig) {
  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  // Initialize after page load
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      setTimeout(initialize, 2000);
    });
  } else {
    setTimeout(initialize, 2000);
  }
} else {
}
