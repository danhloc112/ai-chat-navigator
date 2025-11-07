// Default settings
const defaultSettings = {
  mode: "buttons", // 'buttons' or 'timeline'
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

// Load settings
async function loadSettings() {
  const result = await chrome.storage.sync.get(["chatNavSettings"]);
  return result.chatNavSettings || defaultSettings;
}

// Save settings
async function saveSettings(settings) {
  await chrome.storage.sync.set({ chatNavSettings: settings });
}

// Hex to RGBA
function hexToRgba(hex, opacity) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity / 100})`;
}

// Update buttons preview
function updateButtonsPreview() {
  const size = document.getElementById("btn-size").value;
  const bgColor = document.getElementById("btn-bg-color").value;
  const bgOpacity = document.getElementById("btn-bg-opacity").value;
  const iconColor = document.getElementById("btn-icon-color").value;
  const iconOpacity = document.getElementById("btn-icon-opacity").value;

  const preview = document.getElementById("buttons-preview");
  const buttons = ["⤒", "⇡", "⇣", "⤓"];

  preview.innerHTML = "";
  buttons.forEach((icon) => {
    const btn = document.createElement("div");
    btn.className = "preview-button";
    btn.style.width = size + "px";
    btn.style.height = size + "px";
    btn.style.background = hexToRgba(bgColor, bgOpacity);
    btn.style.color = hexToRgba(iconColor, iconOpacity);
    btn.textContent = icon;
    preview.appendChild(btn);
  });
}

// Update timeline preview
function updateTimelinePreview() {
  const trackWidth = document.getElementById("tl-track-width").value;
  const dotSize = document.getElementById("tl-dot-size").value;
  const trackColor = document.getElementById("tl-track-color").value;
  const trackOpacity = document.getElementById("tl-track-opacity").value;
  const dotColor = document.getElementById("tl-dot-color").value;
  const dotOpacity = document.getElementById("tl-dot-opacity").value;

  const preview = document.getElementById("timeline-preview");
  preview.innerHTML = `
    <div class="preview-track">
      <div class="preview-line" style="
        width: ${trackWidth}px;
        background: ${hexToRgba(trackColor, trackOpacity)};
      "></div>
      ${[20, 45, 70, 90]
        .map(
          (pos) => `
        <div class="preview-dot" style="
          width: ${dotSize}px;
          height: ${dotSize}px;
          background: ${hexToRgba(dotColor, dotOpacity)};
          top: ${pos}%;
        "></div>
      `
        )
        .join("")}
    </div>
  `;
}

// Show success message
function showSuccess(elementId) {
  const el = document.getElementById(elementId);
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2000);
}

// Switch mode
function switchMode(mode) {
  // Update mode options
  document.querySelectorAll(".mode-option").forEach((opt) => {
    opt.classList.remove("active");
  });
  document.querySelector(`[data-mode="${mode}"]`).classList.add("active");

  // Update tab content
  document.getElementById("buttons-tab").style.display =
    mode === "buttons" ? "block" : "none";
  document.getElementById("timeline-tab").style.display =
    mode === "timeline" ? "block" : "none";
}

// Initialize
document.addEventListener("DOMContentLoaded", async () => {
  const settings = await loadSettings();

  // Set current mode
  switchMode(settings.mode);

  // Load button settings
  document.getElementById("btn-right").value = settings.buttons.right;
  document.getElementById("btn-bottom").value = settings.buttons.bottom;
  document.getElementById("btn-size").value = settings.buttons.size;
  document.getElementById("btn-opacity").value = settings.buttons.opacity;
  document.getElementById("btn-bg-color").value = settings.buttons.bgColor;
  document.getElementById("btn-bg-opacity").value = settings.buttons.bgOpacity;
  document.getElementById("btn-icon-color").value = settings.buttons.iconColor;
  document.getElementById("btn-icon-opacity").value =
    settings.buttons.iconOpacity;

  // Load timeline settings
  document.getElementById("tl-right").value = settings.timeline.right;
  document.getElementById("tl-height").value = settings.timeline.height;
  document.getElementById("tl-track-width").value =
    settings.timeline.trackWidth;
  document.getElementById("tl-dot-size").value = settings.timeline.dotSize;
  document.getElementById("tl-track-color").value =
    settings.timeline.trackColor;
  document.getElementById("tl-track-opacity").value =
    settings.timeline.trackOpacity;
  document.getElementById("tl-dot-color").value = settings.timeline.dotColor;
  document.getElementById("tl-dot-opacity").value =
    settings.timeline.dotOpacity;

  updateButtonsPreview();
  updateTimelinePreview();

  // Mode switching
  document.querySelectorAll(".mode-option").forEach((option) => {
    option.addEventListener("click", async () => {
      const mode = option.dataset.mode;
      switchMode(mode);

      // Save mode immediately
      const currentSettings = await loadSettings();
      currentSettings.mode = mode;
      await saveSettings(currentSettings);

      // Notify content script
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (tab) {
        chrome.tabs.sendMessage(tab.id, {
          action: "updateSettings",
          settings: currentSettings,
        });
      }
    });
  });

  // Preview updates
  [
    "btn-size",
    "btn-bg-color",
    "btn-bg-opacity",
    "btn-icon-color",
    "btn-icon-opacity",
  ].forEach((id) => {
    document.getElementById(id).addEventListener("input", updateButtonsPreview);
  });

  [
    "tl-track-width",
    "tl-dot-size",
    "tl-track-color",
    "tl-track-opacity",
    "tl-dot-color",
    "tl-dot-opacity",
  ].forEach((id) => {
    document
      .getElementById(id)
      .addEventListener("input", updateTimelinePreview);
  });

  // Save buttons settings
  document
    .getElementById("save-buttons")
    .addEventListener("click", async () => {
      const currentSettings = await loadSettings();
      const newSettings = {
        ...currentSettings,
        buttons: {
          right: parseInt(document.getElementById("btn-right").value),
          bottom: parseInt(document.getElementById("btn-bottom").value),
          size: parseInt(document.getElementById("btn-size").value),
          opacity: parseInt(document.getElementById("btn-opacity").value),
          bgColor: document.getElementById("btn-bg-color").value,
          bgOpacity: parseInt(document.getElementById("btn-bg-opacity").value),
          iconColor: document.getElementById("btn-icon-color").value,
          iconOpacity: parseInt(
            document.getElementById("btn-icon-opacity").value
          ),
        },
      };

      await saveSettings(newSettings);
      showSuccess("buttons-success");

      // Notify content script
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (tab) {
        chrome.tabs.sendMessage(tab.id, {
          action: "updateSettings",
          settings: newSettings,
        });
      }
    });

  // Save timeline settings
  document
    .getElementById("save-timeline")
    .addEventListener("click", async () => {
      const currentSettings = await loadSettings();
      const newSettings = {
        ...currentSettings,
        timeline: {
          right: parseInt(document.getElementById("tl-right").value),
          height: parseInt(document.getElementById("tl-height").value),
          trackWidth: parseInt(document.getElementById("tl-track-width").value),
          dotSize: parseInt(document.getElementById("tl-dot-size").value),
          trackColor: document.getElementById("tl-track-color").value,
          trackOpacity: parseInt(
            document.getElementById("tl-track-opacity").value
          ),
          dotColor: document.getElementById("tl-dot-color").value,
          dotOpacity: parseInt(document.getElementById("tl-dot-opacity").value),
        },
      };

      await saveSettings(newSettings);
      showSuccess("timeline-success");

      // Notify content script
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (tab) {
        chrome.tabs.sendMessage(tab.id, {
          action: "updateSettings",
          settings: newSettings,
        });
      }
    });
});
