// content.js

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === "SHOW_CONFIRM_MODAL") {
    showConfirmationModal();
  } else if (msg.action === "SCAN_FULL_PAGE") {
    const links = [...document.querySelectorAll("a")].map(a => a.href).filter(href => href);
    if (links.length === 0) {
      sendResponse({ error: "No links found on this page" });
      return;
    }
    checkLinks(links);
    sendResponse({ success: true, linkCount: links.length });
  } else if (msg.action === "SCAN_SECTION") {
    try {
      const element = document.querySelector(msg.selector);
      if (!element) {
        sendResponse({ error: `No element found with selector: ${msg.selector}`, found: false });
        return;
      }
      const links = [...element.querySelectorAll("a")].map(a => a.href).filter(href => href);
      if (links.length === 0) {
        sendResponse({ error: "No links found in the selected section", found: true, linkCount: 0 });
        return;
      }
      checkLinks(links);
      sendResponse({ success: true, found: true, linkCount: links.length });
    } catch (error) {
      sendResponse({ error: `Invalid selector: ${error.message}`, found: false });
    }
  }
  return true; // Keep the message channel open for async response
});

// --- Loader functions ---
function showLoaderModal(totalLinks) {
  const modal = document.createElement("div");
  modal.id = "qa-blc-loader-modal";
  modal.innerHTML = `
    <div class="qa-blc-container">
      <h2>Checking Links...</h2>
      <p>Please wait while all links are being verified.</p>
      <div class="qa-loader">
        <span class="dot">.</span>
        <span class="dot">.</span>
        <span class="dot">.</span>
      </div>
      <p id="qa-progress">0 / ${totalLinks} links checked (0%)</p>
    </div>
  `;
  document.body.appendChild(modal);
  document.body.classList.add("qa-blc-loading");
}

function hideLoaderModal() {
  const modal = document.getElementById("qa-blc-loader-modal");
  if (modal) modal.remove();
  document.body.classList.remove("qa-blc-loading");
}

function updateProgress(count, total) {
  const percent = Math.floor((count / total) * 100);
  const progressEl = document.getElementById("qa-progress");
  if (progressEl)
    progressEl.textContent = `${count} / ${total} links checked (${percent}%)`;
}

// --- Confirmation modal ---
function showConfirmationModal() {
  const modal = document.createElement("div");
  modal.id = "qa-blc-modal";
  modal.innerHTML = `
    <div class="qa-blc-container">
      <h2>Check Broken Links?</h2>
      <p>Do you want to scan this page for broken links?</p>
      <button id="qa-yes" class="qa-btn qa-btn-primary">Yes</button>
      <button id="qa-no" class="qa-btn qa-btn-secondary">No</button>
    </div>
  `;
  document.body.appendChild(modal);

  document.getElementById("qa-yes").onclick = () => {
    modal.remove();
    const links = [...document.querySelectorAll("a")].map(a => a.href);
    checkLinks(links);
  };

  document.getElementById("qa-no").onclick = () => modal.remove();
}

// --- Check links ---
function checkLinks(links) {
  showLoaderModal(links.length);

  let checkedCount = 0;
  const results = [];

  function handleResult(result) {
    results.push(result);
    checkedCount++;
    updateProgress(checkedCount, links.length);
  }

  chrome.runtime.sendMessage({ action: "CHECK_LINKS", links }, (response) => {
    response.results.forEach(r => handleResult(r));
    hideLoaderModal();
    showResultModal(response.results);
  });
}

// --- Result modal ---
function showResultModal(results) {
  const modal = document.createElement("div");
  modal.id = "qa-blc-modal";

  // Sort: failed first
  const sorted = [...results].sort((a, b) => {
    if (a.status === "OK") return 1;
    if (b.status === "OK") return -1;
    return 0;
  });

  let listHTML = sorted
    .map(result => {
      const isOk = result.status === "OK";
      return `
        <li class="qa-blc-row">
          <span class="qa-text" style="color:${isOk ? 'green' : 'red'};">
            ${result.url} — ${result.status}
          </span>
          ${
            !isOk
              ? `<button class="qa-copy-btn" data-url="${result.url}">Copy</button>`
              : ""
          }
        </li>
      `;
    })
    .join("");

  modal.innerHTML = `
    <div class="qa-blc-container">
      <h2>Broken Link Results</h2>
      <ul>${listHTML}</ul>
      <button id="qa-close" class="qa-btn qa-btn-secondary">Close</button>
    </div>
  `;
  document.body.appendChild(modal);

  // copy button handlers
  modal.addEventListener("click", (e) => {
    if (e.target.classList.contains("qa-copy-btn")) {
      const url = e.target.getAttribute("data-url");
      navigator.clipboard.writeText(url);
      e.target.textContent = "Copied!";
      setTimeout(() => (e.target.textContent = "Copy"), 1500);
    }
  });

  document.getElementById("qa-close").onclick = () => modal.remove();
}
