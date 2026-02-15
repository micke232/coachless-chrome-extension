function safeFileName(name) {
  return String(name || "Build.json").replace(/[<>:"/\\|?*\x00-\x1F]/g, "_");
}

function toDataUrl(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  const chunkSize = 0x8000;

  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }

  const base64 = btoa(binary);
  return `data:application/json;base64,${base64}`;
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  try {
    if (!msg || msg.type !== "DOWNLOAD_JSON") return;

    const filename = safeFileName(msg.filename);
    const text = String(msg.text || "{}");
    const url = toDataUrl(text);

    chrome.downloads.download(
      { url, filename, saveAs: true },
      (downloadId) => {
        if (chrome.runtime.lastError) {
          sendResponse({ ok: false, error: chrome.runtime.lastError.message });
          return;
        }
        sendResponse({ ok: true, downloadId });
      }
    );
  } catch (e) {
    sendResponse({ ok: false, error: String(e && e.message ? e.message : e) });
  }

  return true;
});
