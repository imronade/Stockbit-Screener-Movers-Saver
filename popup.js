document.addEventListener("DOMContentLoaded", async () => {
  const btnScan = document.getElementById("btn-scan");
  const btnOpenStockbit = document.getElementById("btn-open-stockbit");
  const statusEl = document.getElementById("status");

  const tabsApi = (typeof browser !== "undefined" && browser.tabs) ? browser.tabs : chrome.tabs;
  let [activeTab] = await tabsApi.query({ active: true, currentWindow: true });

  const isStockbit = activeTab && activeTab.url && activeTab.url.includes("stockbit.com");

  if (!isStockbit) {
    statusEl.innerHTML = "⚠️ Anda belum berada di halaman <strong>Stockbit</strong>.";
    statusEl.style.color = "#f87171";
    btnScan.style.display = "none";
    btnOpenStockbit.style.display = "flex";
  } else {
    statusEl.textContent = "Terhubung dengan halaman Stockbit.";
    statusEl.style.color = "#34d399";
  }

  btnOpenStockbit.addEventListener("click", () => {
    tabsApi.create({ url: "https://stockbit.com/" });
    window.close();
  });

  btnScan.addEventListener("click", () => {
    if (!activeTab || !activeTab.id) return;

    btnScan.disabled = true;
    btnScan.innerHTML = "<span>⏳ Membuka Screener...</span>";
    statusEl.textContent = "Mengirim instruksi ke Stockbit...";

    tabsApi.sendMessage(activeTab.id, { action: "triggerBsjpScan" }, (response) => {
      if (chrome.runtime && chrome.runtime.lastError) {
        statusEl.innerHTML = "⚠️ Harap Refresh (F5) tab Stockbit Anda lalu coba lagi.";
        statusEl.style.color = "#f87171";
        btnScan.disabled = false;
        btnScan.innerHTML = "<span>⚡ Scan BSJP & Tampilkan Pop-up</span>";
      } else {
        statusEl.textContent = "Modal BSJP terbuka di Stockbit!";
        setTimeout(() => window.close(), 600);
      }
    });
  });
});
