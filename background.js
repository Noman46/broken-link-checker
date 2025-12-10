// background.js

// Listen for messages from content script
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === "CHECK_LINKS") {
    checkAllLinks(msg.links).then(results => {
      sendResponse({ results });
    });
    return true; // allow async response
  }
});

// Async function to check links
async function checkAllLinks(links) {
  const results = [];

  for (const url of links) {
    try {
      const res = await fetch(url, { method: "GET" });
      results.push({
        url,
        status: res.ok ? "OK" : `BROKEN (${res.status})`
      });
    } catch (err) {
      results.push({
        url,
        status: "Manual Check Needed"
      });
    }
  }

  return results;
}
