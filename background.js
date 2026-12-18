// Background Service Worker untuk Chrome & Firefox (Manifest V3)
// Mengeksekusi HTTP POST ke Google Apps Script tanpa terhalang Content Security Policy (CSP)

const runtimeApi = (typeof browser !== "undefined" && browser.runtime) ? browser.runtime : chrome.runtime;

runtimeApi.onInstalled.addListener(() => {
  console.log("[Stockbit Saver] Extension terpasang/diperbarui.");
});

const GITHUB_RAW_MANIFEST_URL = "https://raw.githubusercontent.com/imronade/Stockbit-Screener-Movers-Saver/main/manifest.json";
const GITHUB_ZIP_DOWNLOAD_URL = "https://github.com/imronade/Stockbit-Screener-Movers-Saver/archive/refs/heads/main.zip";
const GITHUB_REPO_URL = "https://github.com/imronade/Stockbit-Screener-Movers-Saver";

function compareVersions(a, b) {
  const pa = String(a || "0").split(".").map((n) => parseInt(n, 10) || 0);
  const pb = String(b || "0").split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const na = pa[i] || 0;
    const nb = pb[i] || 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  return 0;
}

// Listener pesan dari content script
runtimeApi.onMessage.addListener((request, sender, sendResponse) => {
  if (request && request.action === "checkExtensionUpdate") {
    const currentVersion = (runtimeApi.getManifest && runtimeApi.getManifest().version) || "0.0.0";
    const url = `${GITHUB_RAW_MANIFEST_URL}?t=${Date.now()}`;

    fetch(url, { method: "GET", cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`GitHub mengembalikan HTTP ${res.status}`);
        }
        const remoteManifest = await res.json();
        const latestVersion = remoteManifest.version || "0.0.0";
        const hasUpdate = compareVersions(latestVersion, currentVersion) > 0;
        sendResponse({
          success: true,
          currentVersion,
          latestVersion,
          hasUpdate,
          downloadUrl: GITHUB_ZIP_DOWNLOAD_URL,
          repoUrl: GITHUB_REPO_URL
        });
      })
      .catch((err) => {
        sendResponse({
          success: false,
          currentVersion,
          error: err.message || String(err),
          downloadUrl: GITHUB_ZIP_DOWNLOAD_URL,
          repoUrl: GITHUB_REPO_URL
        });
      });

    return true;
  }

  if (request && request.action === "syncToGoogleSheets") {
    const { url, payload } = request;

    if (!url || typeof url !== "string" || !url.startsWith("http")) {
      sendResponse({ success: false, error: "URL Web App belum diatur atau tidak valid." });
      return false;
    }

    // Menggunakan text/plain agar tidak memicu preflight OPTIONS yang sering gagal di GAS
    fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(payload),
      redirect: "follow"
    })
      .then(async (response) => {
        let responseText = "";
        let json = null;
        try {
          responseText = await response.text();
          json = JSON.parse(responseText);
        } catch (_) {}

        if (response.ok) {
          sendResponse({
            success: true,
            status: response.status,
            data: json,
            raw: responseText
          });
        } else {
          sendResponse({
            success: false,
            error: `Server Google Apps Script mengembalikan HTTP ${response.status}: ${responseText.slice(0, 120)}`
          });
        }
      })
      .catch((err) => {
        console.warn("[Stockbit Saver Background Sync Error]", err);
        sendResponse({
          success: false,
          error: err.message || String(err)
        });
      });

    // Wajib return true untuk async message handling di Manifest V3
    return true;
  }
});
