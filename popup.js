// Get DOM elements
const scanFullPageBtn = document.getElementById("scanFullPageBtn");
const scanSectionBtn = document.getElementById("scanSectionBtn");
const selectorInput = document.getElementById("selectorInput");
const statusMessage = document.getElementById("statusMessage");

// Show status message
function showStatus(message, type = "info") {
  statusMessage.textContent = message;
  statusMessage.className = `status-message show ${type}`;
  setTimeout(() => {
    statusMessage.classList.remove("show");
  }, 3000);
}

// Scan full page
scanFullPageBtn.addEventListener("click", async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    chrome.tabs.sendMessage(
      tab.id,
      { action: "SCAN_FULL_PAGE" },
      (response) => {
        if (chrome.runtime.lastError) {
          showStatus("Content script not loaded. Try refreshing the page.", "error");
          return;
        }
        showStatus("Scanning full page...", "info");
      }
    );
  } catch (error) {
    showStatus("Error: " + error.message, "error");
  }
});

// Scan section
scanSectionBtn.addEventListener("click", async () => {
  const selector = selectorInput.value.trim();
  
  if (!selector) {
    showStatus("Please enter a CSS selector or element ID", "error");
    selectorInput.focus();
    return;
  }

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    chrome.tabs.sendMessage(
      tab.id,
      { 
        action: "SCAN_SECTION",
        selector: selector
      },
      (response) => {
        if (chrome.runtime.lastError) {
          showStatus("Content script not loaded. Try refreshing the page.", "error");
          return;
        }
        
        if (response && response.error) {
          showStatus(response.error, "error");
          return;
        }
        
        if (response && response.found) {
          showStatus(`Scanning section (${response.linkCount} links found)...`, "info");
        } else {
          showStatus("No element found with that selector", "error");
        }
      }
    );
  } catch (error) {
    showStatus("Error: " + error.message, "error");
  }
});

// Allow Enter key to trigger section scan
selectorInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    scanSectionBtn.click();
  }
});
