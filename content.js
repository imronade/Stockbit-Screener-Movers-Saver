/**
 * Stockbit Screener & Movers Saver - Unified Content Script
 * Mendukung Google Chrome & Mozilla Firefox (Manifest V3)
 * Menggabungkan Ekspor/Sync Stockbit Screener & Stockbit Movers ke 1 Google Spreadsheet & Excel (.xlsx)
 */

(function () {
  'use strict';
  console.log('[Stockbit Screener & Movers Saver] Script dimuat.');

  // =========================================================================
  // 1. HELPER TOAST & NOTIFIKASI
  // =========================================================================
  function showToast(message, duration = 3500) {
    const existing = document.querySelector('.sb-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'sb-toast';
    toast.innerHTML = `<span>${message}</span>`;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(12px)';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  // =========================================================================
  // 2. PENYIMPANAN URL WEB APP GOOGLE APPS SCRIPT (SHARED STORAGE)
  // =========================================================================
  const STORAGE_KEY = 'sb_gsheet_webhook_url';

  async function getSavedGSheetUrl() {
    return new Promise((resolve) => {
      try {
        const storageApi = (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) ? chrome.storage.local : null;
        if (storageApi) {
          storageApi.get([STORAGE_KEY, 'sb_mover_gsheet_url', 'stockbit_gsheets_webhook'], (result) => {
            if (result && result[STORAGE_KEY]) {
              resolve(result[STORAGE_KEY]);
            } else if (result && result.sb_mover_gsheet_url) {
              resolve(result.sb_mover_gsheet_url);
            } else if (result && result.stockbit_gsheets_webhook) {
              resolve(result.stockbit_gsheets_webhook);
            } else {
              resolve(
                localStorage.getItem(STORAGE_KEY) ||
                localStorage.getItem('sb_mover_gsheet_url') ||
                localStorage.getItem('stockbit_gsheets_webhook') ||
                ''
              );
            }
          });
        } else {
          resolve(
            localStorage.getItem(STORAGE_KEY) ||
            localStorage.getItem('sb_mover_gsheet_url') ||
            localStorage.getItem('stockbit_gsheets_webhook') ||
            ''
          );
        }
      } catch (_) {
        resolve('');
      }
    });
  }

  async function saveGSheetUrl(url) {
    try {
      localStorage.setItem(STORAGE_KEY, url);
      const storageApi = (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) ? chrome.storage.local : null;
      if (storageApi) {
        await storageApi.set({ [STORAGE_KEY]: url });
      }
    } catch (_) {}
  }

  // =========================================================================
  // 3. MODAL SETTINGS (TERPADU UNTUK SCREENER & MOVERS)
  // =========================================================================
  async function openSettingsModal(notice) {
    const existing = document.querySelector('.sb-modal-overlay');
    if (existing) existing.remove();

    const currentUrl = await getSavedGSheetUrl();

    const overlay = document.createElement('div');
    overlay.className = 'sb-modal-overlay';
    overlay.innerHTML = `
      <div class="sb-modal-box">
        <div class="sb-modal-header">
          <h3>⚙️ Pengaturan Web App Google Spreadsheet</h3>
          <button class="sb-modal-close" id="sb-modal-close-btn">&times;</button>
        </div>
        <div class="sb-modal-body">
          ${notice ? `<p style="color: #e53e3e; font-weight: 600;">⚠️ ${notice}</p>` : ''}
          <p>Masukkan <strong>Web App URL</strong> yang Anda peroleh dari Google Spreadsheet (menu <em>Deploy &gt; Web app</em>). URL ini berlaku untuk sinkronisasi <strong>Screener</strong>, <strong>Movers</strong>, maupun <strong>BSJP</strong>:</p>
          <label for="sb-gsheet-input-url">Google Apps Script Web App URL:</label>
          <input type="text" id="sb-gsheet-input-url" placeholder="https://script.google.com/macros/s/.../exec" value="${currentUrl}" />
          <small>Pastikan berawalan <code>https://script.google.com/macros/s/</code> dan berakhiran <code>/exec</code></small>

          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;" />

          <div class="sb-update-section">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px;">
              <strong>🔄 Update Ekstensi (GitHub)</strong>
              <span id="sb-ext-version-badge" style="font-size: 11px; padding: 2px 8px; border-radius: 999px; background: #edf2f7; color: #2d3748; font-weight: 700;">v${(typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getManifest) ? chrome.runtime.getManifest().version : '1.2.1'}</span>
            </div>
            <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 8px;">
              <button type="button" class="sb-btn-secondary" id="sb-check-update-btn">🔍 Cek Update</button>
              <a href="https://github.com/imronade/Stockbit-Screener-Movers-Saver/archive/refs/heads/main.zip" target="_blank" id="sb-download-update-link" class="sb-btn-primary" style="display: none; text-decoration: none;">⬇️ Download Update (.zip)</a>
            </div>
            <div id="sb-update-status" style="font-size: 12px; color: #4a5568; line-height: 1.4;">
              Klik <strong>Cek Update</strong> untuk memeriksa versi terbaru di GitHub.
            </div>
            <small style="display: block; margin-top: 6px; color: #718096;">
              Cara update: ekstrak ZIP &amp; timpa file di folder ekstensi lama (URL Spreadsheet tidak hilang), lalu klik <strong>Reload (🔄)</strong> di <code>chrome://extensions</code>.
            </small>
          </div>
        </div>
        <div class="sb-modal-footer">
          <button class="sb-btn-secondary" id="sb-modal-cancel-btn">Batal</button>
          <button class="sb-btn-primary" id="sb-modal-save-btn">💾 Simpan URL</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const closeBtn = overlay.querySelector('#sb-modal-close-btn');
    const cancelBtn = overlay.querySelector('#sb-modal-cancel-btn');
    const saveBtn = overlay.querySelector('#sb-modal-save-btn');
    const inputEl = overlay.querySelector('#sb-gsheet-input-url');

    function closeModal() {
      overlay.remove();
    }

    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });

    saveBtn.addEventListener('click', async () => {
      const newUrl = (inputEl.value || '').trim();
      if (!newUrl) {
        await saveGSheetUrl('');
        showToast('ℹ️ URL Google Spreadsheet telah dikosongkan.');
        closeModal();
        return;
      }

      if (!newUrl.startsWith('https://script.google.com/macros/s/')) {
        alert('Harap masukkan URL yang valid diawali dengan: https://script.google.com/macros/s/.../exec');
        return;
      }

      await saveGSheetUrl(newUrl);
      showToast('✅ URL Google Spreadsheet berhasil disimpan!');
      closeModal();
    });

    const checkUpdateBtn = overlay.querySelector('#sb-check-update-btn');
    const downloadUpdateLink = overlay.querySelector('#sb-download-update-link');
    const updateStatusEl = overlay.querySelector('#sb-update-status');

    if (checkUpdateBtn && updateStatusEl) {
      checkUpdateBtn.addEventListener('click', () => {
        const runtimeApi = (typeof chrome !== 'undefined' && chrome.runtime) ? chrome.runtime : (typeof browser !== 'undefined' ? browser.runtime : null);
        if (!runtimeApi || !runtimeApi.sendMessage) {
          updateStatusEl.innerHTML = '⚠️ Ekstensi baru direload. Tekan F5 pada halaman Stockbit lalu coba lagi.';
          updateStatusEl.style.color = '#e53e3e';
          return;
        }

        checkUpdateBtn.disabled = true;
        checkUpdateBtn.textContent = '⏳ Mengecek...';
        updateStatusEl.textContent = 'Menghubungi GitHub...';
        updateStatusEl.style.color = '#4a5568';

        runtimeApi.sendMessage({ action: 'checkExtensionUpdate' }, (res) => {
          checkUpdateBtn.disabled = false;
          checkUpdateBtn.textContent = '🔍 Cek Update';

          if (chrome.runtime && chrome.runtime.lastError) {
            updateStatusEl.innerHTML = `❌ Gagal cek update: ${chrome.runtime.lastError.message}`;
            updateStatusEl.style.color = '#e53e3e';
            return;
          }

          if (!res || !res.success) {
            updateStatusEl.innerHTML = `❌ Gagal mengecek GitHub: ${(res && res.error) || 'Koneksi bermasalah'}`;
            updateStatusEl.style.color = '#e53e3e';
            return;
          }

          if (res.hasUpdate) {
            updateStatusEl.innerHTML = `🎉 <strong>Versi baru tersedia: v${res.latestVersion}</strong> (Anda memakai v${res.currentVersion}). Klik tombol Download di atas!`;
            updateStatusEl.style.color = '#2f855a';
            if (downloadUpdateLink) {
              downloadUpdateLink.href = res.downloadUrl;
              downloadUpdateLink.style.display = 'inline-flex';
            }
          } else {
            updateStatusEl.innerHTML = `✅ Ekstensi Anda sudah versi terbaru (<strong>v${res.currentVersion}</strong>).`;
            updateStatusEl.style.color = '#2f855a';
            if (downloadUpdateLink) {
              downloadUpdateLink.style.display = 'none';
            }
          }
        });
      });
    }
  }

  // =========================================================================
  // 4. MODUL: STOCKBIT SCREENER SAVER
  // =========================================================================
  function getScreenerTitle() {
    const headings = document.querySelectorAll('h1, h2, h3, h4');
    for (let el of headings) {
      let t = el.innerText.trim();
      if (t && !t.includes('Stockbit') && !t.includes('Screener Rules') && t.length < 100) {
        return t;
      }
    }

    const candidates = document.querySelectorAll('span, div');
    for (let el of candidates) {
      if (el.children.length === 0 && el.innerText) {
        const text = el.innerText.trim();
        const next = el.nextElementSibling;
        if (next && (next.innerText.includes('Symbols') || next.querySelector('svg'))) {
          return text;
        }
      }
    }

    return 'Stockbit Screener';
  }

  function cleanFileName(name) {
    return name.replace(/[\\/:*?"<>|]/g, '').trim();
  }

  function cleanSheetName(name) {
    let clean = name.replace(/[\\/*?[\]:]/g, '').trim();
    if (clean.length > 31) clean = clean.substring(0, 31).trim();
    return clean || 'Screener';
  }

  function s2ab(s) {
    const buf = new ArrayBuffer(s.length);
    const view = new Uint8Array(buf);
    for (let i = 0; i < s.length; i++) view[i] = s.charCodeAt(i) & 0xff;
    return buf;
  }

  function extractScreenerTableData() {
    const tables = document.querySelectorAll('table');
    if (!tables.length) return null;

    let rowsData = [];
    tables.forEach((table) => {
      const rows = table.querySelectorAll('tr');
      rows.forEach((row, rowIndex) => {
        const cells = row.querySelectorAll('th, td');
        if (!cells.length) return;

        let rowCells = [];
        cells.forEach((cell) => {
          let text = cell.innerText
            .replace(/\u00A0/g, ' ')
            .replace(/\n/g, ' ')
            .trim();
          rowCells.push(text);
        });

        if (!rowsData[rowIndex]) {
          rowsData[rowIndex] = rowCells;
        } else {
          rowsData[rowIndex] = rowsData[rowIndex].concat(rowCells);
        }
      });
    });

    return rowsData.filter((r) => r.some((c) => c !== ''));
  }

  /**
   * Helper penanggalan data bursa (Market Date) berbasis jam buka Bursa Efek Indonesia (09.00 WIB):
   * - Hari Sabtu & Minggu: Bursa tutup -> data Stockbit adalah penutupan Jumat.
   * - Hari Senin s/d Jumat SEBELUM jam 09.00 WIB: Bursa hari ini belum buka -> data Stockbit adalah penutupan hari bursa sebelumnya
   *   (Senin < 09.00 WIB -> Jumat; Selasa s/d Jumat < 09.00 WIB -> hari kemarin H-1).
   * - Hari Senin s/d Jumat SETELAH jam 09.00 WIB: Bursa aktif/tutup hari ini -> data Stockbit adalah hari ini.
   */
  function getMarketDate() {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });

    const parts = formatter.formatToParts(new Date());
    const map = {};
    for (const p of parts) {
      map[p.type] = p.value;
    }

    const y = parseInt(map.year, 10);
    const m = parseInt(map.month, 10);
    const d = parseInt(map.day, 10);
    let hour = parseInt(map.hour, 10);
    if (hour === 24) hour = 0;

    // Patenkan objek Date di jam 12:00 siang WIB untuk hindari pergeseran hari
    const wibDate = new Date(y, m - 1, d, 12, 0, 0);
    const dayOfWeek = wibDate.getDay(); // 0 = Minggu, 1 = Senin, ..., 6 = Sabtu

    let targetDate = new Date(wibDate.getTime());

    if (dayOfWeek === 6) {
      // Sabtu -> data penutupan Jumat (H-1)
      targetDate.setDate(targetDate.getDate() - 1);
    } else if (dayOfWeek === 0) {
      // Minggu -> data penutupan Jumat (H-2)
      targetDate.setDate(targetDate.getDate() - 2);
    } else if (hour < 9) {
      // Senin s/d Jumat SEBELUM jam 09.00 WIB (bursa belum buka):
      if (dayOfWeek === 1) {
        // Senin sebelum jam 09.00 WIB -> data Jumat minggu lalu (H-3)
        targetDate.setDate(targetDate.getDate() - 3);
      } else {
        // Selasa s/d Jumat sebelum jam 09.00 WIB -> data kemarin (H-1)
        targetDate.setDate(targetDate.getDate() - 1);
      }
    } else {
      // Senin s/d Jumat JAM 09.00 WIB ke atas -> data hari ini
    }

    const resYear = targetDate.getFullYear();
    const resMonth = String(targetDate.getMonth() + 1).padStart(2, '0');
    const resDay = String(targetDate.getDate()).padStart(2, '0');

    return {
      ymd: `${resYear}-${resMonth}-${resDay}`,
      dmy: `${resDay}/${resMonth}/${resYear}`,
      compact: `${resYear}${resMonth}${resDay}`
    };
  }

  function downloadScreenerExcel() {
    if (typeof XLSX === 'undefined') {
      showToast('⚠️ Library Excel sedang dimuat, silakan coba sesaat lagi.');
      return;
    }

    const cleanRows = extractScreenerTableData();
    if (!cleanRows || !cleanRows.length) {
      showToast('⚠️ Tabel Screener belum selesai dimuat atau tidak ditemukan.');
      return;
    }

    const rawTitle = getScreenerTitle();
    const today = getMarketDate().ymd;
    const fileName = `${cleanFileName(rawTitle)}_${today}.xlsx`;
    const sheetName = cleanSheetName(rawTitle);

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(cleanRows);
    XLSX.utils.book_append_sheet(wb, ws, sheetName);

    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'binary' });
    const blob = new Blob([s2ab(wbout)], { type: 'application/octet-stream' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast(`🎉 Sukses download Excel: ${fileName}`);
  }

  async function syncScreenerToGoogleSheets() {
    const rawUrl = await getSavedGSheetUrl();
    const webhookUrl = (rawUrl || '').trim();
    if (!webhookUrl) {
      openSettingsModal('Harap isi Web App URL terlebih dahulu.');
      return;
    }

    const cleanRows = extractScreenerTableData();
    if (!cleanRows || cleanRows.length <= 1) {
      showToast('⚠️ Tabel Screener tidak ditemukan atau belum ada data saham.');
      return;
    }

    const headers = cleanRows[0].map((h) => h.trim());
    const symbolIdx = headers.findIndex((h) => /symbol|emiten|saham/i.test(h));
    const priceIdx = headers.findIndex((h) => /price|harga|last/i.test(h));

    let rowsList = [];
    for (let i = 1; i < cleanRows.length; i++) {
      const row = cleanRows[i];
      let emiten = symbolIdx !== -1 ? row[symbolIdx] : row[0];
      if (emiten) emiten = emiten.split(' ')[0].trim();

      let price = priceIdx !== -1 ? (parseFloat(row[priceIdx].replace(/,/g, '')) || row[priceIdx]) : '';

      let metrics = {};
      headers.forEach((colName, cIdx) => {
        if (cIdx !== symbolIdx && colName) {
          metrics[colName] = row[cIdx] || '';
        }
      });

      rowsList.push({
        emiten: emiten || '',
        price: price || '',
        metrics: metrics
      });
    }

    const screenerTitle = getScreenerTitle();
    const payload = {
      type: 'screener',
      action: 'appendScreener',
      screenerName: screenerTitle,
      date: getMarketDate().ymd,
      rows: rowsList
    };

    showToast(`⏳ Mengirim ${rowsList.length} saham "${screenerTitle}" ke Google Sheets...`, 4000);

    const runtimeApi = (typeof chrome !== 'undefined' && chrome.runtime) ? chrome.runtime : (typeof browser !== 'undefined' ? browser.runtime : null);
    if (!runtimeApi || !runtimeApi.sendMessage) {
      showToast('⚠️ Ekstensi baru direload. Silakan tekan F5 pada halaman Stockbit.');
      return;
    }

    runtimeApi.sendMessage(
      {
        action: 'syncToGoogleSheets',
        url: webhookUrl,
        payload: payload
      },
      (res) => {
        if (chrome.runtime && chrome.runtime.lastError) {
          showToast(`❌ Gagal: ${chrome.runtime.lastError.message}`);
          return;
        }
        if (res && res.success) {
          showToast(`✅ Sukses! Data "${screenerTitle}" (${rowsList.length} emiten) tersimpan di Google Sheets.`);
        } else {
          showToast(`❌ Gagal sync: ${(res && res.error) || 'Terjadi kesalahan'}`);
        }
      }
    );
  }

  function injectScreenerFAB() {
    if (!window.location.href.includes('screener')) {
      const container = document.getElementById('sb-unified-container');
      if (container) container.remove();
      return;
    }

    if (document.getElementById('sb-unified-container')) return;

    const container = document.createElement('div');
    container.id = 'sb-unified-container';

    const menu = document.createElement('div');
    menu.id = 'sb-unified-menu';

    // 1. Download Excel
    const itemExcel = document.createElement('button');
    itemExcel.className = 'sb-menu-item';
    itemExcel.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#00ab6b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
        <polyline points="7 10 12 15 17 10"></polyline>
        <line x1="12" y1="15" x2="12" y2="3"></line>
      </svg>
      <span>Download Screener (.xlsx)</span>
    `;
    itemExcel.onclick = () => {
      menu.style.display = 'none';
      downloadScreenerExcel();
    };

    // 2. Sync to Sheets
    const itemSync = document.createElement('button');
    itemSync.className = 'sb-menu-item sync-btn';
    itemSync.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1a73e8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
      </svg>
      <span>Sync Screener ke Sheets</span>
    `;
    itemSync.onclick = () => {
      menu.style.display = 'none';
      syncScreenerToGoogleSheets();
    };

    const divider = document.createElement('div');
    divider.className = 'sb-menu-divider';

    // 3. Setting Web App
    const itemSetting = document.createElement('button');
    itemSetting.className = 'sb-menu-item settings-btn';
    itemSetting.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="3"></circle>
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
      </svg>
      <span>Pengaturan Web App URL</span>
    `;
    itemSetting.onclick = () => {
      menu.style.display = 'none';
      openSettingsModal();
    };

    menu.appendChild(itemExcel);
    menu.appendChild(itemSync);
    menu.appendChild(divider);
    menu.appendChild(itemSetting);

    // Floating Button
    const mainBtn = document.createElement('button');
    mainBtn.id = 'sb-main-btn';
    mainBtn.title = 'Stockbit Screener Saver';
    mainBtn.innerHTML = `
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
        <polyline points="7 10 12 15 17 10"></polyline>
        <line x1="12" y1="15" x2="12" y2="3"></line>
      </svg>
    `;

    mainBtn.onclick = (e) => {
      e.stopPropagation();
      menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
    };

    document.addEventListener('click', (e) => {
      if (!container.contains(e.target)) {
        menu.style.display = 'none';
      }
    });

    container.appendChild(menu);
    container.appendChild(mainBtn);
    document.body.appendChild(container);
  }

  // =========================================================================
  // 5. MODUL: STOCKBIT MOVERS SAVER
  // =========================================================================
  function getTodayString() {
    return getMarketDate().dmy;
  }

  function getTodayCompact() {
    return getMarketDate().compact;
  }

  function findMoversHeader() {
    const all = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, div, span, p'));
    return all.find((el) => {
      const txt = (el.textContent || '').trim();
      return txt === 'Movers' && el.children.length === 0;
    });
  }

  function getMoversPanelContainer() {
    const header = findMoversHeader();
    if (!header) return null;

    let p = header.parentElement;
    for (let i = 0; i < 7; i++) {
      if (!p || p === document.body) break;
      const rect = p.getBoundingClientRect();
      if (rect.width >= 200 && rect.height >= 400 && rect.left >= window.innerWidth * 0.45) {
        return p;
      }
      p = p.parentElement;
    }
    return header.parentElement;
  }

  function getMoversTabElements() {
    const panel = getMoversPanelContainer() || document.body;
    const possibleTabNames = [
      'Top Gainer',
      'Top Loser',
      'Top Value',
      'Top Volume',
      'Top Freq',
      'Top Frequency',
      'Net Foreign Buy',
      'Net Foreign Sell'
    ];

    const tabMap = new Map();
    const rightElements = Array.from(panel.querySelectorAll('*')).filter((el) => {
      const rect = el.getBoundingClientRect();
      return rect.left >= window.innerWidth * 0.45 && rect.width > 0 && rect.height > 0;
    });

    for (const name of possibleTabNames) {
      const found = rightElements.find((el) => {
        return el.children.length === 0 && (el.textContent || '').trim().toLowerCase() === name.toLowerCase();
      });
      if (found) {
        let stdName = name;
        if (name === 'Top Freq') stdName = 'Top Frequency';
        tabMap.set(stdName, found);
      }
    }
    return tabMap;
  }

  function getActiveMoversTabName() {
    const tabs = getMoversTabElements();
    for (const [name, el] of tabs.entries()) {
      const style = window.getComputedStyle(el);
      const isGreen = style.color.includes('0, 176') || style.color.includes('0, 150') || style.color.includes('rgb(0,');
      const isBold = style.fontWeight === 'bold' || parseInt(style.fontWeight || '400') >= 600;
      const hasActiveBorder = style.borderBottomColor && !style.borderBottomColor.includes('transparent') && style.borderBottomWidth !== '0px';
      if (isGreen || isBold || hasActiveBorder) {
        return name;
      }
    }
    return 'Top Gainer';
  }

  async function performMoversExtraction(onProgress, customCategory = null) {
    const activeTab = customCategory || getActiveMoversTabName();
    const panel = getMoversPanelContainer();
    if (!panel) return { activeTab, items: [] };

    const scrollableElements = Array.from(panel.querySelectorAll('*')).filter((el) => {
      const rect = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      const isRightSide = rect.left >= window.innerWidth * 0.45;
      const isVisible = rect.width > 150 && rect.height > 200;
      const canScroll = (style.overflowY === 'auto' || style.overflowY === 'scroll') && el.scrollHeight > el.clientHeight;
      return isRightSide && isVisible && canScroll;
    });

    let scrollEl = scrollableElements[scrollableElements.length - 1] || null;
    const collectedData = new Map();

    const excludeTexts = new Set([
      'BUMN', 'ISSI', 'WBSA', 'IHSG', 'LQ45', 'IDX30', 'KOMPAS100', 'JII70',
      'STREAM', 'PROFILE', 'WATCHLIST', 'PORTFOLIO', 'ORDERBOOK', 'CHARTBIT', 'NEWS', 'FINANCIALS', 'VALUATION',
      'SYMBOL', 'PRICE', 'CHANGE', 'VALUE', 'VOLUME', 'FREQ', 'LAST', 'MORE'
    ]);

    function isElementRed(el) {
      if (!el) return false;
      try {
        let cur = el;
        for (let depth = 0; depth < 4; depth++) {
          if (!cur || cur === document.body) break;

          const compColor = window.getComputedStyle(cur).color || '';
          const m = compColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
          if (m) {
            const r = parseInt(m[1], 10);
            const g = parseInt(m[2], 10);
            const b = parseInt(m[3], 10);
            // Merah: Komponen Red dominan secara signifikan
            if (r > 120 && r > g * 1.25 && r > b * 1.25) {
              return true;
            }
          }

          const cls = String(cur.className || '').toLowerCase();
          if (
            /\b(red|danger|loss|negative|down|sell)\b/.test(cls) ||
            cls.includes('text-red') ||
            cls.includes('color-red') ||
            cls.includes('text-danger') ||
            cls.includes('is-down') ||
            cls.includes('is-negative')
          ) {
            return true;
          }

          const inlineStyle = (cur.getAttribute('style') || '').toLowerCase();
          if (
            inlineStyle.includes('red') ||
            inlineStyle.includes('#ef') ||
            inlineStyle.includes('#dc') ||
            inlineStyle.includes('#eb') ||
            inlineStyle.includes('#ea') ||
            inlineStyle.includes('#e5')
          ) {
            return true;
          }

          cur = cur.parentElement;
        }
      } catch (_) {}
      return false;
    }

    function isElementGreen(el) {
      if (!el) return false;
      try {
        let cur = el;
        for (let depth = 0; depth < 4; depth++) {
          if (!cur || cur === document.body) break;

          const compColor = window.getComputedStyle(cur).color || '';
          const m = compColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
          if (m) {
            const r = parseInt(m[1], 10);
            const g = parseInt(m[2], 10);
            const b = parseInt(m[3], 10);
            // Hijau: Komponen Green dominan secara signifikan
            if (g > 100 && g > r * 1.15) {
              return true;
            }
          }

          const cls = String(cur.className || '').toLowerCase();
          if (
            /\b(green|success|gain|positive|up|buy)\b/.test(cls) ||
            cls.includes('text-green') ||
            cls.includes('color-green') ||
            cls.includes('text-success') ||
            cls.includes('is-up') ||
            cls.includes('is-positive')
          ) {
            return true;
          }

          const inlineStyle = (cur.getAttribute('style') || '').toLowerCase();
          if (
            inlineStyle.includes('green') ||
            inlineStyle.includes('#00875a') ||
            inlineStyle.includes('#10b981') ||
            inlineStyle.includes('#22c55e') ||
            inlineStyle.includes('#16a34a')
          ) {
            return true;
          }

          cur = cur.parentElement;
        }
      } catch (_) {}
      return false;
    }

    function scanVisibleRows() {
      const allPanelElements = Array.from(panel.querySelectorAll('*')).filter((el) => {
        const r = el.getBoundingClientRect();
        return r.left >= window.innerWidth * 0.45 && r.width > 0 && r.height > 0;
      });

      const stockCodeElements = allPanelElements.filter((el) => {
        if (el.children.length > 0) return false;
        const txt = (el.textContent || '').trim();
        return /^[A-Z]{4}$/.test(txt) && !excludeTexts.has(txt.toUpperCase());
      });

      for (const symEl of stockCodeElements) {
        const symbol = symEl.textContent.trim();
        if (collectedData.has(symbol)) {
          const existing = collectedData.get(symbol);
          if (existing && (existing.price !== '-' || existing.value !== '-' || existing.volume !== '-')) {
            continue;
          }
        }

        let rowCandidate = symEl.parentElement;
        let matchedRow = null;
        const panelRect = panel.getBoundingClientRect();
        const minRowWidth = Math.max(160, panelRect.width * 0.55);

        for (let i = 0; i < 8; i++) {
          if (!rowCandidate || rowCandidate === panel || rowCandidate === document.body) break;
          const rect = rowCandidate.getBoundingClientRect();
          const txt = rowCandidate.innerText || '';

          const isRowWidth = rect.width >= minRowWidth;
          const isRowHeight = rect.height >= 20 && rect.height <= 95;
          const hasFinancialData = /\d+[.,]?\d*%/.test(txt) || /\d+[.,]?\d*\s*[BKM]/i.test(txt) || (txt.match(/\d+/g) || []).length >= 2;
          const codeMatches = txt.match(/\b[A-Z]{4}\b/g) || [];
          const validCodes = codeMatches.filter((c) => !excludeTexts.has(c));

          if (isRowWidth && isRowHeight && hasFinancialData && validCodes.length <= 1) {
            matchedRow = rowCandidate;
            break;
          }
          rowCandidate = rowCandidate.parentElement;
        }

        if (!matchedRow) {
          rowCandidate = symEl.parentElement;
          for (let i = 0; i < 7; i++) {
            if (!rowCandidate || rowCandidate === panel || rowCandidate === document.body) break;
            const txt = rowCandidate.innerText || '';
            const rect = rowCandidate.getBoundingClientRect();
            if (rect.height <= 95 && (/\d+[.,]?\d*%/.test(txt) || /\d+[.,]?\d*\s*[BKM]/i.test(txt))) {
              matchedRow = rowCandidate;
              break;
            }
            rowCandidate = rowCandidate.parentElement;
          }
        }

        if (!matchedRow) continue;

        const rawText = matchedRow.innerText || '';
        const rawTokens = rawText
          .replace(/[\r\n\t]+/g, ' ')
          .split(/\s+/)
          .map((t) => t.trim())
          .filter((t) => t.length > 0 && t !== symbol && !excludeTexts.has(t.toUpperCase()));

        const leafElements = Array.from(matchedRow.querySelectorAll('*'))
          .filter((e) => e.children.length === 0 && e.textContent && e.textContent.trim().length > 0)
          .filter((e) => e.textContent.trim() !== symbol && !excludeTexts.has(e.textContent.trim().toUpperCase()));

        const leafItems = leafElements.map((e) => ({ text: e.textContent.trim(), el: e }));

        let tokenItems = [];
        if (leafItems.length >= rawTokens.length) {
          tokenItems = leafItems;
        } else {
          tokenItems = rawTokens.map((tok) => {
            const found = leafItems.find((item) => item.text === tok || item.text.includes(tok));
            return { text: tok, el: found ? found.el : null };
          });
        }

        let price = '-';
        let idxPoints = '-';
        let idxMov = '-';
        let value = '-';
        let volume = '-';
        let freq = '-';
        let netForeign = '-';
        let netForeignEl = null;

        const cleanTokenItems = [];
        for (const item of tokenItems) {
          const combo = item.text.match(/^([0-9.,]+)\s*\(([-+]?[0-9.,]+%)\)$/);
          if (combo) {
            cleanTokenItems.push({ text: combo[1], el: item.el });
            cleanTokenItems.push({ text: combo[2], el: item.el });
            continue;
          }
          const combo2 = item.text.match(/^([0-9.,]+)\s*([-+][0-9.,]+%)$/);
          if (combo2) {
            cleanTokenItems.push({ text: combo2[1], el: item.el });
            cleanTokenItems.push({ text: combo2[2], el: item.el });
            continue;
          }
          cleanTokenItems.push(item);
        }

        const kmbItems = [];
        const pctItems = [];
        const numItems = [];
        const signItems = [];

        for (const item of cleanTokenItems) {
          const tok = item.text;
          if (/^[+-]?[0-9.,]+[BKM]$/i.test(tok)) {
            kmbItems.push(item);
          } else if (tok.includes('%')) {
            pctItems.push({ text: tok.replace(/[()]/g, ''), el: item.el });
          } else if (/^[+-][0-9.,]+$/.test(tok)) {
            signItems.push(item);
          } else if (/^[0-9.,]+$/.test(tok)) {
            numItems.push(item);
          }
        }

        if (numItems.length > 0) {
          price = numItems[0].text;
        }

        if (activeTab === 'Top Gainer' || activeTab === 'Top Loser') {
          if (signItems.length > 0) idxPoints = signItems[0].text;
          if (pctItems.length >= 2) {
            idxMov = pctItems[1].text;
          } else if (pctItems.length === 1) {
            const p0 = pctItems[0].text || '';
            if (p0.startsWith('+') || p0.startsWith('-')) idxMov = p0;
          }

          if (kmbItems.length >= 4) {
            value = kmbItems[0].text;
            volume = kmbItems[1].text;
            freq = kmbItems[2].text;
            netForeign = kmbItems[3].text;
            netForeignEl = kmbItems[3].el;
          } else if (kmbItems.length === 3) {
            value = kmbItems[0].text;
            volume = kmbItems[1].text;
            freq = kmbItems[2].text;
          } else if (kmbItems.length === 2) {
            value = kmbItems[0].text;
            volume = kmbItems[1].text;
            if (numItems.length > 1) freq = numItems[1].text;
          } else if (kmbItems.length === 1) {
            value = kmbItems[0].text;
          }
        } else if (activeTab === 'Top Value') {
          if (kmbItems.length >= 4) {
            value = kmbItems[0].text;
            volume = kmbItems[1].text;
            freq = kmbItems[2].text;
            netForeign = kmbItems[3].text;
            netForeignEl = kmbItems[3].el;
          } else if (kmbItems.length === 3) {
            value = kmbItems[0].text;
            volume = kmbItems[1].text;
            freq = kmbItems[2].text;
          }
        } else if (activeTab === 'Top Volume') {
          if (kmbItems.length >= 4) {
            volume = kmbItems[0].text;
            value = kmbItems[1].text;
            freq = kmbItems[2].text;
            netForeign = kmbItems[3].text;
            netForeignEl = kmbItems[3].el;
          } else if (kmbItems.length === 3) {
            volume = kmbItems[0].text;
            value = kmbItems[1].text;
            freq = kmbItems[2].text;
          }
        } else if (activeTab === 'Top Frequency') {
          if (kmbItems.length >= 4) {
            freq = kmbItems[0].text;
            value = kmbItems[1].text;
            volume = kmbItems[2].text;
            netForeign = kmbItems[3].text;
            netForeignEl = kmbItems[3].el;
          } else if (kmbItems.length === 3) {
            freq = kmbItems[0].text;
            value = kmbItems[1].text;
            volume = kmbItems[2].text;
          }
        } else if (activeTab === 'Net Foreign Buy' || activeTab === 'Net Foreign Sell') {
          if (kmbItems.length >= 4) {
            netForeign = kmbItems[0].text;
            netForeignEl = kmbItems[0].el;
            value = kmbItems[1].text;
            volume = kmbItems[2].text;
            freq = kmbItems[3].text;
          } else if (kmbItems.length === 3) {
            netForeign = kmbItems[0].text;
            netForeignEl = kmbItems[0].el;
            value = kmbItems[1].text;
            volume = kmbItems[2].text;
          }
        }

        // Format kolom Net Foreign:
        // Merah = Foreign Jual -> (value)
        // Hijau = Foreign Beli -> value tanpa tanda kurung
        if (netForeign && netForeign !== '-') {
          const rawNf = String(netForeign).trim();
          const cleanVal = rawNf.replace(/^[-\s()+]+|[()+\s]+$/g, '').trim();

          let isForeignSell = false;

          if (activeTab === 'Net Foreign Sell') {
            isForeignSell = true;
          } else if (activeTab === 'Net Foreign Buy') {
            isForeignSell = false;
          } else {
            // Berlaku untuk Top Gainer, Top Loser, Top Value, Top Volume, Top Frequency
            if (rawNf.startsWith('-') || rawNf.startsWith('(')) {
              isForeignSell = true;
            } else if (rawNf.startsWith('+')) {
              isForeignSell = false;
            } else {
              // Deteksi warna DOM (Merah = Sell, Hijau = Buy)
              if (isElementRed(netForeignEl)) {
                isForeignSell = true;
              } else if (isElementGreen(netForeignEl)) {
                isForeignSell = false;
              } else {
                // Fallback cari elemen yang memuat angka cleanVal pada matchedRow
                const fallbackEl = Array.from(matchedRow.querySelectorAll('*')).find(
                  (e) => e.children.length === 0 && e.textContent && e.textContent.trim().includes(cleanVal)
                );
                if (fallbackEl && isElementRed(fallbackEl)) {
                  isForeignSell = true;
                }
              }
            }
          }

          if (cleanVal) {
            netForeign = isForeignSell ? `(${cleanVal})` : cleanVal;
          }
        }

        const hasValidData = price !== '-' || value !== '-' || volume !== '-' || idxPoints !== '-' || idxMov !== '-';

        if (hasValidData || !collectedData.has(symbol)) {
          collectedData.set(symbol, {
            tanggal: getTodayString(),
            kategori: activeTab,
            symbol,
            price,
            idxPoints,
            idxMov,
            value,
            volume,
            freq,
            netForeign
          });
        }
      }
    }

    if (scrollEl) {
      const maxSteps = 45;
      let prevScrollTop = -1;
      let stuck = 0;

      for (let s = 0; s < maxSteps; s++) {
        scanVisibleRows();
        if (onProgress) onProgress(`[${activeTab}] Mengambil ${collectedData.size} saham...`);

        if (scrollEl.scrollTop === prevScrollTop && s > 0) {
          stuck++;
          if (stuck >= 2) break;
        } else {
          stuck = 0;
        }

        prevScrollTop = scrollEl.scrollTop;
        scrollEl.scrollTop += 320;
        await new Promise((r) => setTimeout(r, 200));
      }
      scrollEl.scrollTop = 0;
    } else {
      scanVisibleRows();
    }

    return {
      activeTab,
      items: Array.from(collectedData.values())
    };
  }

  async function crawlAllMoversTabs(onProgress) {
    const tabMap = getMoversTabElements();
    const tabList = Array.from(tabMap.keys());
    const allRecords = [];

    if (tabList.length === 0) {
      const res = await performMoversExtraction(onProgress);
      return res.items;
    }

    for (let i = 0; i < tabList.length; i++) {
      const tabName = tabList[i];
      const el = tabMap.get(tabName);

      if (onProgress) onProgress(`Membuka tab (${i + 1}/${tabList.length}): ${tabName}...`);

      if (el) {
        el.click();
        await new Promise((r) => setTimeout(r, 1000));
      }

      const res = await performMoversExtraction(onProgress, tabName);
      for (const item of res.items) {
        allRecords.push(item);
      }
    }

    return allRecords;
  }

  function generateMoversDashboardData(allRecords) {
    const emitenMap = new Map();

    for (const row of allRecords) {
      const sym = row.symbol;
      if (!emitenMap.has(sym)) {
        emitenMap.set(sym, {
          symbol: sym,
          kategoriSet: new Set(),
          tanggalSet: new Set(),
          lastPrice: row.price
        });
      }
      const item = emitenMap.get(sym);
      item.kategoriSet.add(row.kategori);
      item.tanggalSet.add(row.tanggal);
      if (row.price && row.price !== '-') item.lastPrice = row.price;
    }

    const dashboardRows = [];
    for (const [sym, data] of emitenMap.entries()) {
      dashboardRows.push({
        Emiten: sym,
        'Total Muncul (Hari)': data.tanggalSet.size,
        'Total Irisan (Kategori)': data.kategoriSet.size,
        'Kategori Irisan': Array.from(data.kategoriSet).join(', '),
        'Harga Terakhir': data.lastPrice
      });
    }

    dashboardRows.sort((a, b) => {
      if (b['Total Irisan (Kategori)'] !== a['Total Irisan (Kategori)']) {
        return b['Total Irisan (Kategori)'] - a['Total Irisan (Kategori)'];
      }
      return b['Total Muncul (Hari)'] - a['Total Muncul (Hari)'];
    });

    return dashboardRows;
  }

  function exportMoversWorkbookXLSX(allRecords) {
    if (typeof XLSX === 'undefined') {
      showToast('⚠️ SheetJS belum terpasang atau gagal dimuat.');
      return;
    }

    const wb = XLSX.utils.book_new();

    const recordHeaders = ['Tanggal', 'Kategori', 'Emiten', 'Price', 'IDX Points', '% IDX Mov', 'Value', 'Volume', 'Freq', 'Net Foreign'];
    const recordRows = allRecords.map((r) => [
      r.tanggal,
      r.kategori,
      r.symbol,
      r.price,
      r.idxPoints,
      r.idxMov,
      r.value,
      r.volume,
      r.freq,
      r.netForeign
    ]);
    const wsRecord = XLSX.utils.aoa_to_sheet([recordHeaders, ...recordRows]);
    XLSX.utils.book_append_sheet(wb, wsRecord, 'movers_records');

    const dashboardData = generateMoversDashboardData(allRecords);
    const dashHeaders = ['Emiten', 'Total Muncul (Hari)', 'Total Irisan (Kategori)', 'Kategori Irisan', 'Harga Terakhir'];
    const dashRows = dashboardData.map((d) => [
      d['Emiten'],
      d['Total Muncul (Hari)'],
      d['Total Irisan (Kategori)'],
      d['Kategori Irisan'],
      d['Harga Terakhir']
    ]);
    const wsDash = XLSX.utils.aoa_to_sheet([dashHeaders, ...dashRows]);
    const dashSheetName = `dashboard_${getTodayCompact()}`;
    XLSX.utils.book_append_sheet(wb, wsDash, dashSheetName);

    const filename = `Stockbit_Movers_Dashboard_${getTodayCompact()}.xlsx`;
    XLSX.writeFile(wb, filename);
  }

  function injectMoversButtons() {
    if (document.getElementById('sb-mover-btn-group')) return;

    const header = findMoversHeader();
    if (!header) return;

    const container = document.createElement('div');
    container.id = 'sb-mover-btn-group';
    container.className = 'sb-mover-btn-container';

    // 1. Tombol Download Excel (.xlsx)
    const btnAllXLSX = document.createElement('button');
    btnAllXLSX.className = 'sb-mover-download-btn sb-mover-all-btn';
    btnAllXLSX.innerHTML = `<span>📊 Download Movers (.xlsx)</span>`;
    btnAllXLSX.title = "Otomatis crawl seluruh tab ke Excel";

    btnAllXLSX.addEventListener('click', async (e) => {
      e.stopPropagation();
      e.preventDefault();
      try {
        btnAllXLSX.disabled = true;
        btnSync.disabled = true;
        btnAllXLSX.innerHTML = `<span>⏳ Proses...</span>`;
        showToast('Memulai auto-crawl semua tab Movers...');

        const allRecords = await crawlAllMoversTabs((msg) => {
          btnAllXLSX.innerHTML = `<span>⏳ ${msg}</span>`;
        });

        if (!allRecords || allRecords.length === 0) {
          showToast('⚠️ Gagal mengumpulkan data Movers.');
          return;
        }

        showToast('Menyusun file Excel (.xlsx)...');
        exportMoversWorkbookXLSX(allRecords);
        showToast(`🎉 Sukses! ${allRecords.length} baris Movers tersimpan ke Excel.`);
      } catch (err) {
        console.error(err);
        showToast('❌ Terjadi kesalahan saat crawl Movers.');
      } finally {
        btnAllXLSX.disabled = false;
        btnSync.disabled = false;
        btnAllXLSX.innerHTML = `<span>📊 Download Movers (.xlsx)</span>`;
      }
    });

    // 2. Tombol Sync ke Google Sheets
    const btnSync = document.createElement('button');
    btnSync.className = 'sb-mover-download-btn sb-mover-sync-btn';
    btnSync.innerHTML = `<span>☁️ Sync Movers ke Sheets</span>`;
    btnSync.title = 'Kirim seluruh data tab movers hari ini langsung ke Google Spreadsheet';

    btnSync.addEventListener('click', async (e) => {
      e.stopPropagation();
      e.preventDefault();

      let rawUrl = await getSavedGSheetUrl();
      let savedUrl = (rawUrl || '').trim();
      if (!savedUrl) {
        showToast('⚙️ Harap isi URL Web App Google Sheets terlebih dahulu.');
        openSettingsModal();
        return;
      }

      try {
        btnSync.disabled = true;
        btnAllXLSX.disabled = true;
        btnSync.innerHTML = `<span>⏳ Crawl data...</span>`;
        showToast('Memulai crawl tab untuk sinkronisasi ke Google Sheets...');

        const allRecords = await crawlAllMoversTabs((msg) => {
          btnSync.innerHTML = `<span>⏳ ${msg}</span>`;
        });

        if (!allRecords || allRecords.length === 0) {
          showToast('⚠️ Tidak ada data movers yang berhasil dikumpulkan.');
          return;
        }

        btnSync.innerHTML = `<span>⏳ Mengirim...</span>`;
        showToast(`Mengirim ${allRecords.length} baris Movers ke Google Sheets...`);

        const payload = {
          type: 'movers',
          action: 'appendMovers',
          records: allRecords
        };

        const runtimeApi = (typeof chrome !== 'undefined' && chrome.runtime) ? chrome.runtime : (typeof browser !== 'undefined' ? browser.runtime : null);
        if (!runtimeApi || !runtimeApi.sendMessage) {
          showToast('⚠️ Ekstensi baru direload. Silakan tekan F5 pada halaman Stockbit.');
          return;
        }

        const bgResponse = await new Promise((resolve) => {
          try {
            runtimeApi.sendMessage(
              {
                action: 'syncToGoogleSheets',
                url: savedUrl,
                payload: payload
              },
              (res) => {
                if (chrome.runtime && chrome.runtime.lastError) {
                  const errMsg = chrome.runtime.lastError.message || '';
                  resolve({ success: false, error: errMsg });
                } else {
                  resolve(res || { success: true });
                }
              }
            );
          } catch (sendErr) {
            resolve({
              success: false,
              error: 'Koneksi ekstensi terputus. Harap Refresh halaman Stockbit (F5).'
            });
          }
        });

        if (bgResponse && bgResponse.success) {
          const count = bgResponse.data && bgResponse.data.count ? bgResponse.data.count : allRecords.length;
          showToast(`🎉 Sukses Sync! ${count} baris Movers telah masuk ke Google Sheets.`);
        } else {
          const detail = bgResponse && bgResponse.error ? bgResponse.error : 'Gagal mengirim data.';
          showToast(`❌ ${detail}`);
        }
      } catch (err) {
        console.error('[Stockbit Movers Sync Error]', err);
        const errDetail = err && err.message ? err.message : String(err);
        showToast(`❌ Gagal sync: ${errDetail.slice(0, 80)}`);
      } finally {
        btnSync.disabled = false;
        btnAllXLSX.disabled = false;
        btnSync.innerHTML = `<span>☁️ Sync Movers ke Sheets</span>`;
      }
    });

    // 3. Tombol BSJP Screener Pop-up
    const btnBsjp = document.createElement('button');
    btnBsjp.id = 'sb-bsjp-inline-btn';
    btnBsjp.className = 'sb-mover-download-btn sb-mover-bsjp-btn';
    btnBsjp.innerHTML = `<span>⚡ BSJP</span>`;
    btnBsjp.title = `BSJP Screener Movers: Top Gainer >${BSJP_CONFIG.minGainerPct}%, Top Vol ${BSJP_CONFIG.topVolLimit}, Top Freq ${BSJP_CONFIG.topFreqLimit} (Efektif 15.25 - 15.30 WIB)`;

    btnBsjp.addEventListener('click', async (e) => {
      e.stopPropagation();
      e.preventDefault();
      btnBsjp.disabled = true;
      btnAllXLSX.disabled = true;
      btnSync.disabled = true;
      btnBsjp.innerHTML = `<span>⏳ Scan...</span>`;
      showToast('Memulai screening BSJP (Top Gainer x Vol x Freq)...');

      try {
        const result = await runBsjpScreening((msg) => {
          showToast(msg, 1500);
        });
        openBsjpModal(result);
      } catch (err) {
        console.error('[BSJP Screener Error]', err);
        showToast(`❌ ${err.message || 'Gagal membaca Movers Stockbit.'}`);
        openBsjpModal(lastBsjpScanResult);
      } finally {
        btnBsjp.disabled = false;
        btnAllXLSX.disabled = false;
        btnSync.disabled = false;
        btnBsjp.innerHTML = `<span>⚡ BSJP</span>`;
      }
    });

    // 4. Tombol Settings
    const btnSettings = document.createElement('button');
    btnSettings.className = 'sb-mover-download-btn sb-mover-settings-btn';
    btnSettings.innerHTML = `<span>⚙️</span>`;
    btnSettings.title = 'Pengaturan URL Web App Google Sheets';
    btnSettings.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();
      openSettingsModal();
    });

    container.appendChild(btnAllXLSX);
    container.appendChild(btnSync);
    container.appendChild(btnBsjp);
    container.appendChild(btnSettings);

    header.parentElement.insertBefore(container, header.nextSibling);
  }

  // =========================================================================
  // 6. MODUL: STOCKBIT BSJP SCREENER (GAINER & LOSER x NET FOREIGN BUY)
  // =========================================================================
  const BSJP_CONFIG = {
    minGainerPct: 7.0,
    topVolLimit: 20,
    topFreqLimit: 20,
    requireTopValue: false,
    topValLimit: 20
  };

  const BSJP_LOSER_FOREIGN_CONFIG = {
    minLoserDropPct: 2.0,
    topLoserLimit: 75,
    topForeignBuyLimit: 75,
    requireTopVolume: false,
    topVolLimit: 20,
    requireTopValue: false,
    topValLimit: 20
  };

  let lastBsjpScanResult = {
    timestamp: null,
    gainerList: [],
    qualifiedGainers: [],
    volumeList: [],
    freqList: [],
    valueList: [],
    bsjpCandidates: [],
    loserForeignTimestamp: null,
    loserList: [],
    qualifiedLosers: [],
    foreignBuyList: [],
    loserForeignVolumeList: [],
    loserForeignValueList: [],
    loserForeignCandidates: []
  };

  try {
    const savedBsjpCfg = localStorage.getItem('sb_bsjp_config');
    if (savedBsjpCfg) {
      Object.assign(BSJP_CONFIG, JSON.parse(savedBsjpCfg));
    }
  } catch (_) {}

  try {
    const savedLoserCfg = localStorage.getItem('sb_bsjp_loser_foreign_config');
    if (savedLoserCfg) {
      Object.assign(BSJP_LOSER_FOREIGN_CONFIG, JSON.parse(savedLoserCfg));
    }
  } catch (_) {}

  function saveBsjpConfig() {
    try {
      localStorage.setItem('sb_bsjp_config', JSON.stringify(BSJP_CONFIG));
    } catch (_) {}
  }

  function saveBsjpLoserForeignConfig() {
    try {
      localStorage.setItem('sb_bsjp_loser_foreign_config', JSON.stringify(BSJP_LOSER_FOREIGN_CONFIG));
    } catch (_) {}
  }

  function extractBsjpChangePercent(text) {
    if (!text || typeof text !== 'string') return null;

    const match = text.match(/\(([-+]?[0-9.,]+)%?\)/);
    if (match && match[1]) {
      const numStr = match[1].replace(/,/g, '.');
      const val = parseFloat(numStr);
      if (!isNaN(val)) {
        return {
          raw: (val >= 0 ? '+' : '') + val.toFixed(2) + '%',
          value: val
        };
      }
    }

    const altMatch = text.match(/([-+]?[0-9.,]+)\s*%/);
    if (altMatch && altMatch[1]) {
      const numStr = altMatch[1].replace(/,/g, '.');
      const val = parseFloat(numStr);
      if (!isNaN(val)) {
        return {
          raw: (val >= 0 ? '+' : '') + val.toFixed(2) + '%',
          value: val
        };
      }
    }

    return null;
  }

  function formatBsjpChange(changeRaw) {
    if (!changeRaw || changeRaw === '-') return '(+0.00%)';
    const clean = String(changeRaw).replace(/[()]/g, '').trim();
    const withSign = clean.startsWith('+') || clean.startsWith('-') ? clean : `+${clean}`;
    return `(${withSign})`;
  }

  function formatBsjpCandidateForCopy(c, mode = 'gainer') {
    const changeStr = formatBsjpChange(c.changeRaw);
    const line1 = `${c.symbol} ${changeStr}`;
    if (mode === 'loser_foreign') {
      const line2 = `Top Loser Rank #${c.loserRank}, Net Foreign Buy Rank #${c.foreignBuyRank} (${c.netForeign})`;
      return `${line1}\n${line2}`;
    }
    const line2 = `Top Volume di Rank ${c.volRank} (${c.volValue}), Top Freq Rank ${c.freqRank} (${c.freqValue})`;
    return `${line1}\n${line2}`;
  }

  function formatAllBsjpCandidatesForCopy(candidates, mode = 'gainer') {
    return candidates.map((c) => formatBsjpCandidateForCopy(c, mode)).join('\n\n');
  }

  async function extractBsjpTabRows(tabName, maxCount = 50, onStatus = null) {
    const panel = getMoversPanelContainer();
    if (!panel) return [];

    const scrollableElements = Array.from(panel.querySelectorAll('*')).filter((el) => {
      const rect = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      const isRightSide = rect.left >= window.innerWidth * 0.4;
      const isVisible = rect.width > 150 && rect.height > 200;
      const canScroll = (style.overflowY === 'auto' || style.overflowY === 'scroll') && el.scrollHeight > el.clientHeight;
      return isRightSide && isVisible && canScroll;
    });

    let scrollEl = scrollableElements[scrollableElements.length - 1] || null;
    const collectedData = new Map();
    const orderedList = [];

    const excludeTexts = new Set([
      'BUMN', 'ISSI', 'WBSA', 'IHSG', 'LQ45', 'IDX30', 'KOMPAS100', 'JII70',
      'STREAM', 'PROFILE', 'WATCHLIST', 'PORTFOLIO', 'ORDERBOOK', 'CHARTBIT', 'NEWS', 'FINANCIALS', 'VALUATION',
      'SYMBOL', 'PRICE', 'CHANGE', 'VALUE', 'VOLUME', 'FREQ', 'LAST', 'MORE', 'MOVERS'
    ]);

    function scanRows() {
      const allPanelElements = Array.from(panel.querySelectorAll('*')).filter((el) => {
        const r = el.getBoundingClientRect();
        return r.left >= window.innerWidth * 0.4 && r.width > 0 && r.height > 0;
      });

      const tickerElements = allPanelElements.filter((el) => {
        if (el.children.length > 0) return false;
        const txt = (el.textContent || '').trim();
        return /^[A-Z]{4}$/.test(txt) && !excludeTexts.has(txt.toUpperCase());
      });

      for (const symEl of tickerElements) {
        const symbol = symEl.textContent.trim();
        if (collectedData.has(symbol)) continue;

        let rowCandidate = symEl.parentElement;
        let matchedRow = null;
        const panelRect = panel.getBoundingClientRect();
        const minRowWidth = Math.max(160, panelRect.width * 0.5);

        for (let i = 0; i < 8; i++) {
          if (!rowCandidate || rowCandidate === panel || rowCandidate === document.body) break;
          const rect = rowCandidate.getBoundingClientRect();
          const txt = rowCandidate.innerText || '';

          const isRowWidth = rect.width >= minRowWidth;
          const isRowHeight = rect.height >= 18 && rect.height <= 95;
          const hasFinancialData = /\d+[.,]?\d*%/.test(txt) || /\d+[.,]?\d*\s*[BKM]/i.test(txt) || (txt.match(/\d+/g) || []).length >= 2;
          const codeMatches = (txt.match(/\b[A-Z]{4}\b/g) || []).filter((c) => !excludeTexts.has(c));

          if (isRowWidth && isRowHeight && hasFinancialData && codeMatches.length <= 1) {
            matchedRow = rowCandidate;
            break;
          }
          rowCandidate = rowCandidate.parentElement;
        }

        if (!matchedRow) {
          rowCandidate = symEl.parentElement;
          for (let i = 0; i < 6; i++) {
            if (!rowCandidate || rowCandidate === panel || rowCandidate === document.body) break;
            const txt = rowCandidate.innerText || '';
            const rect = rowCandidate.getBoundingClientRect();
            if (rect.height <= 95 && (/\d+[.,]?\d*%/.test(txt) || /\d+[.,]?\d*\s*[BKM]/i.test(txt))) {
              matchedRow = rowCandidate;
              break;
            }
            rowCandidate = rowCandidate.parentElement;
          }
        }

        if (!matchedRow) continue;

        const rowText = matchedRow.innerText || '';
        const leafElements = Array.from(matchedRow.querySelectorAll('*'))
          .filter((e) => e.children.length === 0 && e.textContent && e.textContent.trim().length > 0)
          .filter((e) => e.textContent.trim() !== symbol && !excludeTexts.has(e.textContent.trim().toUpperCase()));

        let changeInfo = extractBsjpChangePercent(rowText);
        if (!changeInfo) {
          for (const leaf of leafElements) {
            const parsed = extractBsjpChangePercent(leaf.textContent.trim());
            if (parsed) {
              changeInfo = parsed;
              break;
            }
          }
        }

        const rawTokens = rowText.replace(/[\r\n\t]+/g, ' ').split(/\s+/).map((t) => t.trim()).filter((t) => t.length > 0 && t !== symbol);

        let price = '-';
        let valueStr = '-';
        let volumeStr = '-';
        let freqStr = '-';
        let netForeignStr = '-';

        const kmbTokens = [];
        const numTokens = [];

        for (const tok of rawTokens) {
          if (/^[+-]?[0-9.,]+[BKM]$/i.test(tok)) {
            kmbTokens.push(tok);
          } else if (/^[0-9.,]+$/.test(tok) && !tok.includes('%')) {
            numTokens.push(tok);
          }
        }

        if (numTokens.length > 0) {
          price = numTokens[0];
        }

        if (tabName === 'Top Gainer' || tabName === 'Top Loser') {
          if (kmbTokens.length >= 3) {
            valueStr = kmbTokens[0];
            volumeStr = kmbTokens[1];
            freqStr = kmbTokens[2];
            if (kmbTokens[3]) netForeignStr = kmbTokens[3];
          } else if (kmbTokens.length === 2) {
            valueStr = kmbTokens[0];
            volumeStr = kmbTokens[1];
            if (numTokens.length > 1) freqStr = numTokens[1];
          } else if (kmbTokens.length === 1) {
            valueStr = kmbTokens[0];
          }
        } else if (tabName === 'Top Volume') {
          if (kmbTokens.length >= 3) {
            volumeStr = kmbTokens[0];
            valueStr = kmbTokens[1];
            freqStr = kmbTokens[2];
            if (kmbTokens[3]) netForeignStr = kmbTokens[3];
          }
        } else if (tabName === 'Top Freq' || tabName === 'Top Frequency') {
          if (kmbTokens.length >= 3) {
            freqStr = kmbTokens[0];
            valueStr = kmbTokens[1];
            volumeStr = kmbTokens[2];
            if (kmbTokens[3]) netForeignStr = kmbTokens[3];
          }
        } else if (tabName === 'Top Value') {
          if (kmbTokens.length >= 3) {
            valueStr = kmbTokens[0];
            volumeStr = kmbTokens[1];
            freqStr = kmbTokens[2];
            if (kmbTokens[3]) netForeignStr = kmbTokens[3];
          }
        } else if (tabName === 'Net Foreign Buy' || tabName === 'Net Foreign Sell') {
          if (kmbTokens.length >= 1) {
            netForeignStr = kmbTokens[0];
            if (kmbTokens[1]) valueStr = kmbTokens[1];
            if (kmbTokens[2]) volumeStr = kmbTokens[2];
            if (kmbTokens[3]) freqStr = kmbTokens[3];
          }
        }

        const rank = orderedList.length + 1;
        const record = {
          rank,
          symbol,
          price,
          changePercent: changeInfo ? changeInfo.value : 0,
          changeRaw: changeInfo ? changeInfo.raw : '-',
          value: valueStr,
          volume: volumeStr,
          freq: freqStr,
          netForeign: netForeignStr,
          rawRowText: rowText
        };

        collectedData.set(symbol, record);
        orderedList.push(record);

        if (orderedList.length >= maxCount) break;
      }
    }

    if (scrollEl) {
      const initialScroll = scrollEl.scrollTop;
      const maxScrolls = Math.max(12, Math.ceil(maxCount / 4) + 4);
      let prevScrollTop = -1;
      for (let s = 0; s < maxScrolls; s++) {
        scanRows();
        if (orderedList.length >= maxCount) break;
        if (onStatus) onStatus(`[${tabName}] Membaca ${orderedList.length}/${maxCount} saham...`);

        scrollEl.scrollTop += 260;
        await new Promise((r) => setTimeout(r, 150));
        if (scrollEl.scrollTop === prevScrollTop) break;
        prevScrollTop = scrollEl.scrollTop;
      }
      scrollEl.scrollTop = initialScroll;
    } else {
      scanRows();
    }

    return orderedList;
  }

  async function runBsjpScreening(onProgress) {
    const tabMap = getMoversTabElements();
    const gainerTab = tabMap.get('Top Gainer');
    const volumeTab = tabMap.get('Top Volume');
    const freqTab = tabMap.get('Top Frequency') || tabMap.get('Top Freq');

    if (!gainerTab || !volumeTab || !freqTab) {
      throw new Error('Panel Movers Stockbit belum ditemukan atau belum termuat di layar. Buka dashboard Stockbit!');
    }

    // 1. CRAWL TOP GAINER
    if (onProgress) onProgress('Membuka tab Top Gainer...');
    gainerTab.click();
    await new Promise((r) => setTimeout(r, 700));

    if (onProgress) onProgress('Mengambil data Top Gainer...');
    const gainerList = await extractBsjpTabRows('Top Gainer', 40, onProgress);

    const qualifiedGainers = gainerList.filter((item) => item.changePercent > BSJP_CONFIG.minGainerPct);

    // 2. CRAWL TOP VOLUME
    if (onProgress) onProgress(`Membuka tab Top Volume (${BSJP_CONFIG.topVolLimit} Teratas)...`);
    volumeTab.click();
    await new Promise((r) => setTimeout(r, 700));

    if (onProgress) onProgress(`Mengambil ${BSJP_CONFIG.topVolLimit} teratas Top Volume...`);
    const volumeList = await extractBsjpTabRows('Top Volume', BSJP_CONFIG.topVolLimit, onProgress);
    const topVolume = volumeList.slice(0, BSJP_CONFIG.topVolLimit);

    // 3. CRAWL TOP FREQ
    if (onProgress) onProgress(`Membuka tab Top Freq (${BSJP_CONFIG.topFreqLimit} Teratas)...`);
    freqTab.click();
    await new Promise((r) => setTimeout(r, 700));

    if (onProgress) onProgress(`Mengambil ${BSJP_CONFIG.topFreqLimit} teratas Top Freq...`);
    const freqList = await extractBsjpTabRows('Top Freq', BSJP_CONFIG.topFreqLimit, onProgress);
    const topFreq = freqList.slice(0, BSJP_CONFIG.topFreqLimit);

    // 4. OPSIONAL: TOP VALUE
    let valueList = [];
    if (tabMap.has('Top Value')) {
      if (onProgress) onProgress('Membuka tab Top Value...');
      const valueTab = tabMap.get('Top Value');
      valueTab.click();
      await new Promise((r) => setTimeout(r, 650));
      valueList = await extractBsjpTabRows('Top Value', BSJP_CONFIG.topValLimit, onProgress);
    }

    // Kembalikan ke tab Top Gainer
    gainerTab.click();

    const gainerMap = new Map(qualifiedGainers.map((item) => [item.symbol, item]));
    const volumeMap = new Map(topVolume.map((item) => [item.symbol, item]));
    const freqMap = new Map(topFreq.map((item) => [item.symbol, item]));
    const valueMap = new Map(valueList.map((item) => [item.symbol, item]));

    const candidates = [];
    for (const [symbol, gainerItem] of gainerMap.entries()) {
      const inVolume = volumeMap.has(symbol);
      const inFreq = freqMap.has(symbol);
      const inValue = valueMap.has(symbol);

      let isMatch = inVolume && inFreq;
      if (BSJP_CONFIG.requireTopValue) {
        isMatch = isMatch && inValue;
      }

      if (isMatch) {
        const volItem = volumeMap.get(symbol);
        const freqItem = freqMap.get(symbol);
        const valItem = valueMap.get(symbol);

        candidates.push({
          symbol,
          price: gainerItem.price !== '-' ? gainerItem.price : (volItem ? volItem.price : '-'),
          changePercent: gainerItem.changePercent,
          changeRaw: gainerItem.changeRaw,
          gainerRank: gainerItem.rank,
          volRank: volItem ? volItem.rank : '-',
          volValue: volItem ? volItem.volume : gainerItem.volume,
          freqRank: freqItem ? freqItem.rank : '-',
          freqValue: freqItem ? freqItem.freq : gainerItem.freq,
          valRank: valItem ? valItem.rank : '-',
          valAmount: valItem ? valItem.value : (gainerItem.value !== '-' ? gainerItem.value : '-'),
          netForeign: gainerItem.netForeign !== '-' ? gainerItem.netForeign : (volItem ? volItem.netForeign : '-'),
          inTopValue: inValue
        });
      }
    }

    candidates.sort((a, b) => {
      const rankSumA = (typeof a.volRank === 'number' ? a.volRank : 99) + (typeof a.freqRank === 'number' ? a.freqRank : 99);
      const rankSumB = (typeof b.volRank === 'number' ? b.volRank : 99) + (typeof b.freqRank === 'number' ? b.freqRank : 99);
      return rankSumA - rankSumB;
    });

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    lastBsjpScanResult = {
      ...lastBsjpScanResult,
      timestamp: timeStr,
      gainerList,
      qualifiedGainers,
      volumeList: topVolume,
      freqList: topFreq,
      valueList,
      bsjpCandidates: candidates
    };

    return lastBsjpScanResult;
  }

  async function runBsjpLoserForeignScreening(onProgress) {
    const tabMap = getMoversTabElements();
    const loserTab = tabMap.get('Top Loser');
    const foreignBuyTab = tabMap.get('Net Foreign Buy');

    if (!loserTab || !foreignBuyTab) {
      throw new Error('Tab Top Loser atau Net Foreign Buy pada Panel Movers Stockbit belum ditemukan. Pastikan dashboard Stockbit terbuka!');
    }

    // 1. CRAWL TOP LOSER
    if (onProgress) onProgress(`Membuka tab Top Loser (${BSJP_LOSER_FOREIGN_CONFIG.topLoserLimit} Teratas)...`);
    loserTab.click();
    await new Promise((r) => setTimeout(r, 700));

    if (onProgress) onProgress(`Mengambil ${BSJP_LOSER_FOREIGN_CONFIG.topLoserLimit} teratas Top Loser...`);
    const loserList = await extractBsjpTabRows('Top Loser', BSJP_LOSER_FOREIGN_CONFIG.topLoserLimit, onProgress);
    const topLosers = loserList.slice(0, BSJP_LOSER_FOREIGN_CONFIG.topLoserLimit);
    const minDrop = Math.abs(BSJP_LOSER_FOREIGN_CONFIG.minLoserDropPct || 0);
    const qualifiedLosers = topLosers.filter((item) => {
      if (minDrop === 0) return item.changePercent < 0;
      return item.changePercent <= -minDrop;
    });

    // 2. CRAWL NET FOREIGN BUY
    if (onProgress) onProgress(`Membuka tab Net Foreign Buy (${BSJP_LOSER_FOREIGN_CONFIG.topForeignBuyLimit} Teratas)...`);
    foreignBuyTab.click();
    await new Promise((r) => setTimeout(r, 700));

    if (onProgress) onProgress(`Mengambil ${BSJP_LOSER_FOREIGN_CONFIG.topForeignBuyLimit} teratas Net Foreign Buy...`);
    const foreignBuyRaw = await extractBsjpTabRows('Net Foreign Buy', BSJP_LOSER_FOREIGN_CONFIG.topForeignBuyLimit, onProgress);
    const topForeignBuy = foreignBuyRaw.slice(0, BSJP_LOSER_FOREIGN_CONFIG.topForeignBuyLimit);

    // 3. OPSIONAL: TOP VOLUME
    let volumeList = [];
    if (BSJP_LOSER_FOREIGN_CONFIG.requireTopVolume && tabMap.has('Top Volume')) {
      if (onProgress) onProgress(`Membuka tab Top Volume (${BSJP_LOSER_FOREIGN_CONFIG.topVolLimit} Teratas)...`);
      tabMap.get('Top Volume').click();
      await new Promise((r) => setTimeout(r, 650));
      volumeList = await extractBsjpTabRows('Top Volume', BSJP_LOSER_FOREIGN_CONFIG.topVolLimit, onProgress);
      volumeList = volumeList.slice(0, BSJP_LOSER_FOREIGN_CONFIG.topVolLimit);
    }

    // 4. OPSIONAL: TOP VALUE
    let valueList = [];
    if (BSJP_LOSER_FOREIGN_CONFIG.requireTopValue && tabMap.has('Top Value')) {
      if (onProgress) onProgress(`Membuka tab Top Value (${BSJP_LOSER_FOREIGN_CONFIG.topValLimit} Teratas)...`);
      tabMap.get('Top Value').click();
      await new Promise((r) => setTimeout(r, 650));
      valueList = await extractBsjpTabRows('Top Value', BSJP_LOSER_FOREIGN_CONFIG.topValLimit, onProgress);
      valueList = valueList.slice(0, BSJP_LOSER_FOREIGN_CONFIG.topValLimit);
    }

    // Kembalikan ke tab Top Loser
    loserTab.click();

    const loserMap = new Map(qualifiedLosers.map((item) => [item.symbol, item]));
    const foreignBuyMap = new Map(topForeignBuy.map((item) => [item.symbol, item]));
    const volumeMap = new Map(volumeList.map((item) => [item.symbol, item]));
    const valueMap = new Map(valueList.map((item) => [item.symbol, item]));

    const candidates = [];
    for (const [symbol, loserItem] of loserMap.entries()) {
      const inForeignBuy = foreignBuyMap.has(symbol);
      if (!inForeignBuy) continue;

      const inVolume = volumeMap.has(symbol);
      const inValue = valueMap.has(symbol);

      if (BSJP_LOSER_FOREIGN_CONFIG.requireTopVolume && !inVolume) continue;
      if (BSJP_LOSER_FOREIGN_CONFIG.requireTopValue && !inValue) continue;

      const fbItem = foreignBuyMap.get(symbol);
      const volItem = volumeMap.get(symbol);
      const valItem = valueMap.get(symbol);

      candidates.push({
        symbol,
        price: loserItem.price !== '-' ? loserItem.price : (fbItem ? fbItem.price : '-'),
        changePercent: loserItem.changePercent,
        changeRaw: loserItem.changeRaw,
        loserRank: loserItem.rank,
        foreignBuyRank: fbItem ? fbItem.rank : '-',
        netForeign: (fbItem && fbItem.netForeign !== '-') ? fbItem.netForeign : loserItem.netForeign,
        volRank: volItem ? volItem.rank : '-',
        volValue: volItem ? volItem.volume : (loserItem.volume !== '-' ? loserItem.volume : (fbItem ? fbItem.volume : '-')),
        valRank: valItem ? valItem.rank : '-',
        valAmount: valItem ? valItem.value : (loserItem.value !== '-' ? loserItem.value : (fbItem ? fbItem.value : '-')),
        freqValue: loserItem.freq !== '-' ? loserItem.freq : (fbItem ? fbItem.freq : '-'),
        inTopVolume: inVolume,
        inTopValue: inValue
      });
    }

    candidates.sort((a, b) => {
      const rankSumA = (typeof a.loserRank === 'number' ? a.loserRank : 99) + (typeof a.foreignBuyRank === 'number' ? a.foreignBuyRank : 99);
      const rankSumB = (typeof b.loserRank === 'number' ? b.loserRank : 99) + (typeof b.foreignBuyRank === 'number' ? b.foreignBuyRank : 99);
      return rankSumA - rankSumB;
    });

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    lastBsjpScanResult = {
      ...lastBsjpScanResult,
      loserForeignTimestamp: timeStr,
      loserList: topLosers,
      qualifiedLosers,
      foreignBuyList: topForeignBuy,
      loserForeignVolumeList: volumeList,
      loserForeignValueList: valueList,
      loserForeignCandidates: candidates
    };

    return lastBsjpScanResult;
  }

  async function runActiveBsjpScreening(onProgress) {
    if (activeBsjpMode === 'loser_foreign') {
      return runBsjpLoserForeignScreening(onProgress);
    }
    return runBsjpScreening(onProgress);
  }

  async function syncBsjpToGoogleSheets(scanData, btnEl = null, mode = activeBsjpMode) {
    const isLoserForeign = mode === 'loser_foreign';
    const candidates = isLoserForeign
      ? ((scanData && scanData.loserForeignCandidates) || [])
      : ((scanData && scanData.bsjpCandidates) || []);
    if (candidates.length === 0) {
      showToast(`⚠️ Belum ada kandidat ${isLoserForeign ? 'BSJP Loser x Foreign' : 'BSJP'} yang lolos untuk disimpan ke Sheets.`);
      return;
    }

    const rawUrl = await getSavedGSheetUrl();
    const webhookUrl = (rawUrl || '').trim();
    if (!webhookUrl) {
      openSettingsModal('Harap isi Web App URL terlebih dahulu sebelum sync BSJP.');
      return;
    }

    const runtimeApi = (typeof chrome !== 'undefined' && chrome.runtime) ? chrome.runtime : (typeof browser !== 'undefined' ? browser.runtime : null);
    if (!runtimeApi || !runtimeApi.sendMessage) {
      showToast('⚠️ Ekstensi baru direload. Silakan tekan F5 pada halaman Stockbit.');
      return;
    }

    const payload = {
      type: 'bsjp',
      action: 'appendBsjp',
      mode: isLoserForeign ? 'loser_foreign' : 'gainer',
      date: getMarketDate().ymd,
      timestamp: isLoserForeign ? (scanData.loserForeignTimestamp || '') : (scanData.timestamp || ''),
      config: isLoserForeign ? { ...BSJP_LOSER_FOREIGN_CONFIG } : { ...BSJP_CONFIG },
      candidates: candidates
    };

    if (btnEl) {
      btnEl.disabled = true;
      btnEl.innerHTML = '<span>⏳ Menyimpan...</span>';
    }
    showToast(`⏳ Mengirim ${candidates.length} kandidat BSJP ke sheet bsjp_records...`, 3500);

    try {
      const bgResponse = await new Promise((resolve) => {
        runtimeApi.sendMessage(
          {
            action: 'syncToGoogleSheets',
            url: webhookUrl,
            payload: payload
          },
          (res) => {
            if (chrome.runtime && chrome.runtime.lastError) {
              resolve({ success: false, error: chrome.runtime.lastError.message });
            } else {
              resolve(res || { success: true });
            }
          }
        );
      });

      if (bgResponse && bgResponse.success) {
        const count = (bgResponse.data && bgResponse.data.count) || candidates.length;
        showToast(`✅ Sukses! ${count} kandidat BSJP tersimpan ke sheet bsjp_records.`);
      } else {
        showToast(`❌ Gagal sync BSJP: ${(bgResponse && bgResponse.error) || 'Terjadi kesalahan'}`);
      }
    } catch (err) {
      showToast(`❌ Gagal sync BSJP: ${err.message || String(err)}`);
    } finally {
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.innerHTML = '<span>☁️ Sync BSJP ke Sheets</span>';
      }
    }
  }

  let activeBsjpMode = 'gainer'; // 'gainer' | 'loser_foreign'
  const activeBsjpTabByMode = {
    gainer: 'bsjp',
    loser_foreign: 'bsjp'
  };

  function getActiveBsjpTab() {
    return activeBsjpTabByMode[activeBsjpMode] || 'bsjp';
  }

  function setActiveBsjpTab(tab) {
    activeBsjpTabByMode[activeBsjpMode] = tab;
  }

  function openBsjpModal(scanData = lastBsjpScanResult) {
    const existing = document.getElementById('sb-bsjp-modal-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'sb-bsjp-modal-overlay';
    overlay.className = 'sb-bsjp-modal-overlay';

    renderBsjpModalContent(overlay, scanData);
    document.body.appendChild(overlay);

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.remove();
    });

    const escListener = (e) => {
      if (e.key === 'Escape') {
        overlay.remove();
        document.removeEventListener('keydown', escListener);
      }
    };
    document.addEventListener('keydown', escListener);
  }

  function renderBsjpModalContent(overlay, scanData) {
    const isLoserMode = activeBsjpMode === 'loser_foreign';
    const activeTab = getActiveBsjpTab();
    const gainerCount = (scanData.bsjpCandidates || []).length;
    const loserForeignCount = (scanData.loserForeignCandidates || []).length;
    const timeStr = isLoserMode
      ? (scanData.loserForeignTimestamp || 'Belum di-scan')
      : (scanData.timestamp || 'Baru saja');

    const subTabsHtml = isLoserMode
      ? `
          <button class="sb-bsjp-tab-btn ${activeTab === 'bsjp' ? 'active' : ''}" data-tab="bsjp">
            🎯 Lolos Loser x Foreign (${loserForeignCount})
          </button>
          <button class="sb-bsjp-tab-btn ${activeTab === 'loser' ? 'active' : ''}" data-tab="loser">
            📉 Top Loser ≤-${BSJP_LOSER_FOREIGN_CONFIG.minLoserDropPct}% (${(scanData.qualifiedLosers || []).length})
          </button>
          <button class="sb-bsjp-tab-btn ${activeTab === 'foreign_buy' ? 'active' : ''}" data-tab="foreign_buy">
            🌐 Top ${BSJP_LOSER_FOREIGN_CONFIG.topForeignBuyLimit} Net Foreign Buy (${(scanData.foreignBuyList || []).length})
          </button>
          ${BSJP_LOSER_FOREIGN_CONFIG.requireTopVolume ? `
          <button class="sb-bsjp-tab-btn ${activeTab === 'lf_volume' ? 'active' : ''}" data-tab="lf_volume">
            📊 Top ${BSJP_LOSER_FOREIGN_CONFIG.topVolLimit} Volume
          </button>` : ''}
          ${BSJP_LOSER_FOREIGN_CONFIG.requireTopValue ? `
          <button class="sb-bsjp-tab-btn ${activeTab === 'lf_value' ? 'active' : ''}" data-tab="lf_value">
            💰 Top ${BSJP_LOSER_FOREIGN_CONFIG.topValLimit} Value
          </button>` : ''}
          <button class="sb-bsjp-tab-btn ${activeTab === 'settings' ? 'active' : ''}" data-tab="settings">
            ⚙️ Filter Loser x Foreign
          </button>
        `
      : `
          <button class="sb-bsjp-tab-btn ${activeTab === 'bsjp' ? 'active' : ''}" data-tab="bsjp">
            🎯 Lolos BSJP (${gainerCount})
          </button>
          <button class="sb-bsjp-tab-btn ${activeTab === 'gainer' ? 'active' : ''}" data-tab="gainer">
            📈 Top Gainer &gt;${BSJP_CONFIG.minGainerPct}% (${(scanData.qualifiedGainers || []).length})
          </button>
          <button class="sb-bsjp-tab-btn ${activeTab === 'volume' ? 'active' : ''}" data-tab="volume">
            📊 Top ${BSJP_CONFIG.topVolLimit} Volume
          </button>
          <button class="sb-bsjp-tab-btn ${activeTab === 'freq' ? 'active' : ''}" data-tab="freq">
            ⚡ Top ${BSJP_CONFIG.topFreqLimit} Freq
          </button>
          <button class="sb-bsjp-tab-btn ${activeTab === 'value' ? 'active' : ''}" data-tab="value">
            💰 Top Value
          </button>
          <button class="sb-bsjp-tab-btn ${activeTab === 'settings' ? 'active' : ''}" data-tab="settings">
            ⚙️ Filter BSJP
          </button>
        `;

    overlay.innerHTML = `
      <div class="sb-bsjp-modal-box">
        <!-- MODAL HEADER -->
        <div class="sb-bsjp-modal-header">
          <div class="sb-bsjp-title-area">
            <div class="sb-bsjp-icon-badge">⚡</div>
            <div>
              <div class="sb-bsjp-title-row">
                <h2 class="sb-bsjp-title">BSJP Screener Movers</h2>
                <span class="sb-bsjp-version-badge">v1.2</span>
              </div>
            </div>
          </div>

          <div class="sb-bsjp-header-actions">
            <button id="sb-bsjp-btn-rescan" class="sb-bsjp-btn-action sb-bsjp-btn-refresh" title="Scan ulang data terkini sesuai menu aktif">
              <span>🔄 Scan Ulang</span>
            </button>
            <button id="sb-bsjp-btn-sync" class="sb-bsjp-btn-action sb-bsjp-btn-sync" title="Simpan hasil BSJP ke Google Sheets (sheet bsjp_records)">
              <span>☁️ Sync BSJP ke Sheets</span>
            </button>
            <button id="sb-bsjp-btn-copy" class="sb-bsjp-btn-action sb-bsjp-btn-secondary" title="Salin ticker hasil screening">
              <span>📋 Copy Tickers</span>
            </button>
            <button id="sb-bsjp-btn-close" class="sb-bsjp-btn-close" title="Tutup Modal (ESC)">&times;</button>
          </div>
        </div>

        <!-- PRIMARY MODE SWITCHER (ATURAN BSJP) -->
        <div class="sb-bsjp-mode-bar">
          <button class="sb-bsjp-mode-btn ${!isLoserMode ? 'active' : ''}" data-mode="gainer">
            <span>⚡ BSJP Gainer (Aturan Sekarang)</span>
            <span class="sb-bsjp-mode-count">${gainerCount}</span>
          </button>
          <button class="sb-bsjp-mode-btn sb-bsjp-mode-btn-loser ${isLoserMode ? 'active' : ''}" data-mode="loser_foreign">
            <span>📉 BSJP Loser x Foreign Buy</span>
            <span class="sb-bsjp-mode-count">${loserForeignCount}</span>
          </button>
        </div>

        <!-- PROGRESS STATUS BAR -->
        <div id="sb-bsjp-scan-progress" class="sb-bsjp-scan-progress" style="display: none;">
          <div class="sb-bsjp-spinner"></div>
          <span id="sb-bsjp-progress-text">Memproses data...</span>
        </div>

        <!-- EFFECTIVE TIME NOTICE BANNER -->
        <div class="sb-bsjp-notice-banner">
          <span>⏰ <strong>Notice:</strong> Efektif di-run jam <strong>15.25 - 15.30 WIB</strong></span>
          <span>${isLoserMode ? '🌐 Cari saham <strong>Top Loser</strong> yang diakumulasi <strong>Net Foreign Buy</strong>' : '📌 Hasil bisa langsung disimpan ke sheet <strong>bsjp_records</strong>'}</span>
        </div>

        <!-- STATS & INFO BAR -->
        <div class="sb-bsjp-info-bar">
          <div class="sb-bsjp-info-left">
            <span class="sb-bsjp-timestamp">⏰ Update: ${timeStr}${timeStr !== 'Belum di-scan' ? ' WIB' : ''}</span>
          </div>
          <div class="sb-bsjp-info-right">
            <span class="sb-bsjp-note-pill">💡 Rekomendasi Ambil 3 saham max 5</span>
          </div>
        </div>

        <!-- NAVIGATION TABS -->
        <div class="sb-bsjp-tabs">
          ${subTabsHtml}
        </div>

        <!-- MODAL BODY VIEWPORT -->
        <div class="sb-bsjp-modal-body">
          <div id="sb-bsjp-tab-content">
            ${renderBsjpActiveTabBody(scanData)}
          </div>
        </div>

        <!-- MODAL FOOTER -->
        <div class="sb-bsjp-modal-footer">
          <div class="sb-bsjp-checklist-tip">
            <strong>⚠️ Ingat:</strong> Setelah screening, <em>jangan lupa dianalisa dulu</em> sebelum entry buy!
          </div>
        </div>
      </div>
    `;

    setupBsjpModalListeners(overlay, scanData);
  }

  function renderBsjpActiveTabBody(scanData) {
    const activeTab = getActiveBsjpTab();

    // =====================================================================
    // MODE 2: BSJP LOSER x NET FOREIGN BUY
    // =====================================================================
    if (activeBsjpMode === 'loser_foreign') {
      if (activeTab === 'bsjp') {
        const candidates = scanData.loserForeignCandidates || [];
        if (candidates.length === 0) {
          const hasScanned = Boolean(scanData.loserForeignTimestamp);
          return `
            <div class="sb-bsjp-empty-state">
              <div class="sb-bsjp-empty-icon">${hasScanned ? '🔍' : '🌐'}</div>
              <h3>${hasScanned ? 'Belum Ada Saham Loser x Foreign Buy Yang Lolos' : 'Siap Scan BSJP Loser x Foreign Buy'}</h3>
              <p>${hasScanned
                ? `Tidak ditemukan saham yang secara bersamaan masuk <strong>Top Loser (≤-${BSJP_LOSER_FOREIGN_CONFIG.minLoserDropPct}%, Top ${BSJP_LOSER_FOREIGN_CONFIG.topLoserLimit})</strong> dan <strong>Net Foreign Buy (Top ${BSJP_LOSER_FOREIGN_CONFIG.topForeignBuyLimit})</strong>.`
                : 'Klik tombol di bawah untuk memindai tab <strong>Top Loser</strong> dan <strong>Net Foreign Buy</strong> di Movers Stockbit.'
              }</p>
              <div class="sb-bsjp-empty-tips">
                <strong>Strategi BSJP Loser x Foreign Buy:</strong>
                <ul>
                  <li>Mencari saham yang sedang turun (masuk <strong>Top Loser</strong>) namun justru diakumulasi asing (<strong>Net Foreign Buy</strong>).</li>
                  <li>Atur batas penurunan &amp; peringkat secara terpisah di tab <strong>⚙️ Filter Loser x Foreign</strong>.</li>
                </ul>
              </div>
              <button class="sb-bsjp-btn-action sb-bsjp-btn-refresh" id="sb-empty-rescan-btn">
                🔄 Scan Loser x Foreign Sekarang
              </button>
            </div>
          `;
        }

        return `
          <div class="sb-bsjp-candidate-grid">
            ${candidates.map((item, idx) => `
              <div class="sb-bsjp-card sb-bsjp-card-loser">
                <div class="sb-bsjp-card-header">
                  <div class="sb-bsjp-card-ticker-box">
                    <span class="sb-bsjp-card-number">#${idx + 1}</span>
                    <a href="https://stockbit.com/symbol/${item.symbol}" target="_blank" class="sb-bsjp-card-ticker" title="Buka Profil ${item.symbol}">
                      ${item.symbol}
                    </a>
                    <span class="sb-badge-pill sb-badge-foreign" title="Masuk Net Foreign Buy!">🌐 Foreign Buy</span>
                  </div>
                  <div class="sb-bsjp-card-price-box">
                    <span class="sb-bsjp-card-price">Rp ${item.price}</span>
                    <span class="sb-bsjp-card-change sb-bsjp-card-change-red" title="Penurunan harga">${item.changeRaw}</span>
                  </div>
                </div>

                <div class="sb-bsjp-card-metrics">
                  <div class="sb-bsjp-metric-item">
                    <span class="sb-bsjp-metric-label">📉 Top Loser</span>
                    <span class="sb-bsjp-metric-val">Rank #${item.loserRank}</span>
                  </div>
                  <div class="sb-bsjp-metric-item">
                    <span class="sb-bsjp-metric-label">🌐 Net Foreign Buy</span>
                    <span class="sb-bsjp-metric-val sb-bsjp-text-green">Rank #${item.foreignBuyRank} <small>(${item.netForeign})</small></span>
                  </div>
                  <div class="sb-bsjp-metric-item">
                    <span class="sb-bsjp-metric-label">💰 Turnover Value</span>
                    <span class="sb-bsjp-metric-val">${item.valAmount}</span>
                  </div>
                  <div class="sb-bsjp-metric-item">
                    <span class="sb-bsjp-metric-label">📊 Volume / Freq</span>
                    <span class="sb-bsjp-metric-val">${item.volValue} / ${item.freqValue}</span>
                  </div>
                </div>

                <div class="sb-bsjp-card-actions">
                  <a href="https://stockbit.com/symbol/${item.symbol}/chartbit" target="_blank" class="sb-bsjp-action-link sb-link-chart">
                    📈 Chartbit
                  </a>
                  <button class="sb-bsjp-action-link sb-link-copy sb-bsjp-copy-single" data-symbol="${item.symbol}" title="Salin format saham ini">
                    📋 Salin
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        `;
      }

      if (activeTab === 'loser') {
        return renderBsjpSimpleTable(scanData.qualifiedLosers || [], 'Top Loser', [
          { label: 'Rank', field: 'rank', prefix: '#' },
          { label: 'Ticker', field: 'symbol', isTicker: true },
          { label: 'Harga', field: 'price' },
          { label: 'Perubahan (%)', field: 'changeRaw', isChange: true },
          { label: 'Value', field: 'value' },
          { label: 'Volume', field: 'volume' },
          { label: 'Freq', field: 'freq' }
        ]);
      }

      if (activeTab === 'foreign_buy') {
        return renderBsjpSimpleTable(scanData.foreignBuyList || [], 'Net Foreign Buy', [
          { label: 'Rank', field: 'rank', prefix: '#' },
          { label: 'Ticker', field: 'symbol', isTicker: true },
          { label: 'Net Foreign Buy', field: 'netForeign', isHighlight: true },
          { label: 'Harga', field: 'price' },
          { label: 'Perubahan (%)', field: 'changeRaw', isChange: true },
          { label: 'Value', field: 'value' },
          { label: 'Volume', field: 'volume' }
        ]);
      }

      if (activeTab === 'lf_volume') {
        return renderBsjpSimpleTable(scanData.loserForeignVolumeList || [], 'Top Volume', [
          { label: 'Rank', field: 'rank', prefix: '#' },
          { label: 'Ticker', field: 'symbol', isTicker: true },
          { label: 'Volume', field: 'volume', isHighlight: true },
          { label: 'Harga', field: 'price' },
          { label: 'Perubahan (%)', field: 'changeRaw', isChange: true },
          { label: 'Value', field: 'value' }
        ]);
      }

      if (activeTab === 'lf_value') {
        return renderBsjpSimpleTable(scanData.loserForeignValueList || [], 'Top Value', [
          { label: 'Rank', field: 'rank', prefix: '#' },
          { label: 'Ticker', field: 'symbol', isTicker: true },
          { label: 'Value', field: 'value', isHighlight: true },
          { label: 'Harga', field: 'price' },
          { label: 'Perubahan (%)', field: 'changeRaw', isChange: true },
          { label: 'Volume', field: 'volume' }
        ]);
      }

      if (activeTab === 'settings') {
        return `
          <div class="sb-bsjp-settings-panel">
            <h3>⚙️ Kustomisasi Filter BSJP Loser x Foreign Buy</h3>
            <p class="sb-bsjp-settings-desc">
              Pengaturan khusus untuk aturan <strong>BSJP Loser yang di-Net Buy Foreign</strong>. Tersimpan terpisah dari aturan BSJP Gainer.
            </p>

            <div class="sb-bsjp-form-group">
              <label for="cfg-lf-drop-pct">
                Minimal Penurunan Top Loser (%):
                <span class="sb-bsjp-label-hint">(Default: ≥ 2.0%, isi 0 untuk semua loser)</span>
              </label>
              <div class="sb-bsjp-input-row">
                <input type="number" id="cfg-lf-drop-pct" step="0.5" min="0" max="35" value="${BSJP_LOSER_FOREIGN_CONFIG.minLoserDropPct}" />
                <span>%</span>
              </div>
              <small>Contoh: isi 2 berarti hanya saham Top Loser yang turun ≤ -2.0%.</small>
            </div>

            <div class="sb-bsjp-form-group">
              <label for="cfg-lf-loser-limit">
                Batas Peringkat Top Loser:
                <span class="sb-bsjp-label-hint">(Default: 75 teratas)</span>
              </label>
              <div class="sb-bsjp-input-row">
                <input type="number" id="cfg-lf-loser-limit" step="1" min="5" max="150" value="${BSJP_LOSER_FOREIGN_CONFIG.topLoserLimit}" />
                <span>saham</span>
              </div>
            </div>

            <div class="sb-bsjp-form-group">
              <label for="cfg-lf-foreign-limit">
                Batas Peringkat Net Foreign Buy:
                <span class="sb-bsjp-label-hint">(Default: 75 teratas)</span>
              </label>
              <div class="sb-bsjp-input-row">
                <input type="number" id="cfg-lf-foreign-limit" step="1" min="5" max="150" value="${BSJP_LOSER_FOREIGN_CONFIG.topForeignBuyLimit}" />
                <span>saham</span>
              </div>
            </div>

            <div class="sb-bsjp-form-group sb-bsjp-checkbox-group">
              <label class="sb-bsjp-checkbox-label">
                <input type="checkbox" id="cfg-lf-req-volume" ${BSJP_LOSER_FOREIGN_CONFIG.requireTopVolume ? 'checked' : ''} />
                <span><strong>Filter Tambahan:</strong> Wajib juga masuk Top ${BSJP_LOSER_FOREIGN_CONFIG.topVolLimit} Volume</span>
              </label>
            </div>

            <div class="sb-bsjp-form-group sb-bsjp-checkbox-group">
              <label class="sb-bsjp-checkbox-label">
                <input type="checkbox" id="cfg-lf-req-value" ${BSJP_LOSER_FOREIGN_CONFIG.requireTopValue ? 'checked' : ''} />
                <span><strong>Filter Tambahan:</strong> Wajib juga masuk Top ${BSJP_LOSER_FOREIGN_CONFIG.topValLimit} Value (Turnover)</span>
              </label>
            </div>

            <div class="sb-bsjp-settings-actions">
              <button id="sb-bsjp-lf-save-cfg-btn" class="sb-bsjp-btn-action sb-bsjp-btn-refresh">
                💾 Simpan &amp; Scan Loser x Foreign
              </button>
              <button id="sb-bsjp-lf-reset-cfg-btn" class="sb-bsjp-btn-action sb-bsjp-btn-secondary">
                ↩️ Reset ke Default (2%, 75, 75)
              </button>
            </div>
          </div>
        `;
      }

      return '';
    }

    // =====================================================================
    // MODE 1: BSJP GAINER (ATURAN SEKARANG)
    // =====================================================================
    if (activeTab === 'bsjp') {
      const candidates = scanData.bsjpCandidates || [];
      if (candidates.length === 0) {
        return `
          <div class="sb-bsjp-empty-state">
            <div class="sb-bsjp-empty-icon">🔍</div>
            <h3>Belum Ada Saham Yang Lolos Kriteria</h3>
            <p>Tidak ditemukan saham yang secara bersamaan masuk di <strong>Top Gainer (&gt;${BSJP_CONFIG.minGainerPct}%)</strong>, <strong>Top Volume (${BSJP_CONFIG.topVolLimit})</strong>, dan <strong>Top Freq (${BSJP_CONFIG.topFreqLimit})</strong>.</p>
            <div class="sb-bsjp-empty-tips">
              <strong>Tips Trading BSJP:</strong>
              <ul>
                <li>Screening paling <strong>efektif di-run jam 15.25 - 15.30 WIB</strong> menjelang penutupan sesi 2 saat tren harga dan volume hari itu sudah terkumpul solid.</li>
                <li>Anda bisa menurunkan threshold di tab <strong>⚙️ Filter</strong> (misal min kenaikan &gt; 5% atau top 25).</li>
              </ul>
            </div>
            <button class="sb-bsjp-btn-action sb-bsjp-btn-refresh" id="sb-empty-rescan-btn">
              🔄 Scan Ulang Sekarang
            </button>
          </div>
        `;
      }

      return `
        <div class="sb-bsjp-candidate-grid">
          ${candidates.map((item, idx) => `
            <div class="sb-bsjp-card">
              <div class="sb-bsjp-card-header">
                <div class="sb-bsjp-card-ticker-box">
                  <span class="sb-bsjp-card-number">#${idx + 1}</span>
                  <a href="https://stockbit.com/symbol/${item.symbol}" target="_blank" class="sb-bsjp-card-ticker" title="Buka Profil ${item.symbol}">
                    ${item.symbol}
                  </a>
                  ${item.inTopValue ? '<span class="sb-badge-pill sb-badge-val" title="Juga masuk Top Value!">⭐ Top Value</span>' : ''}
                </div>
                <div class="sb-bsjp-card-price-box">
                  <span class="sb-bsjp-card-price">Rp ${item.price}</span>
                  <span class="sb-bsjp-card-change" title="Kenaikan harga di dalam kurung">${item.changeRaw}</span>
                </div>
              </div>

              <div class="sb-bsjp-card-metrics">
                <div class="sb-bsjp-metric-item">
                  <span class="sb-bsjp-metric-label">📊 Top Volume</span>
                  <span class="sb-bsjp-metric-val">Rank #${item.volRank} <small>(${item.volValue})</small></span>
                </div>
                <div class="sb-bsjp-metric-item">
                  <span class="sb-bsjp-metric-label">⚡ Top Freq</span>
                  <span class="sb-bsjp-metric-val">Rank #${item.freqRank} <small>(${item.freqValue})</small></span>
                </div>
                <div class="sb-bsjp-metric-item">
                  <span class="sb-bsjp-metric-label">💰 Turnover Value</span>
                  <span class="sb-bsjp-metric-val">${item.valAmount}</span>
                </div>
                <div class="sb-bsjp-metric-item">
                  <span class="sb-bsjp-metric-label">🌐 Foreign Flow</span>
                  <span class="sb-bsjp-metric-val ${item.netForeign.startsWith('(') || item.netForeign.startsWith('-') ? 'sb-bsjp-text-red' : 'sb-bsjp-text-green'}">
                    ${item.netForeign}
                  </span>
                </div>
              </div>

              <div class="sb-bsjp-card-actions">
                <a href="https://stockbit.com/symbol/${item.symbol}/chartbit" target="_blank" class="sb-bsjp-action-link sb-link-chart">
                  📈 Chartbit
                </a>
                <button class="sb-bsjp-action-link sb-link-copy sb-bsjp-copy-single" data-symbol="${item.symbol}" title="Salin format saham ini">
                  📋 Salin
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    if (activeTab === 'gainer') {
      return renderBsjpSimpleTable(scanData.qualifiedGainers || [], 'Top Gainer', [
        { label: 'Rank', field: 'rank', prefix: '#' },
        { label: 'Ticker', field: 'symbol', isTicker: true },
        { label: 'Harga', field: 'price' },
        { label: 'Kenaikan (%)', field: 'changeRaw', isChange: true },
        { label: 'Value', field: 'value' },
        { label: 'Volume', field: 'volume' },
        { label: 'Freq', field: 'freq' }
      ]);
    }

    if (activeTab === 'volume') {
      return renderBsjpSimpleTable(scanData.volumeList || [], 'Top Volume', [
        { label: 'Rank', field: 'rank', prefix: '#' },
        { label: 'Ticker', field: 'symbol', isTicker: true },
        { label: 'Volume', field: 'volume', isHighlight: true },
        { label: 'Harga', field: 'price' },
        { label: 'Kenaikan (%)', field: 'changeRaw', isChange: true },
        { label: 'Value', field: 'value' },
        { label: 'Freq', field: 'freq' }
      ]);
    }

    if (activeTab === 'freq') {
      return renderBsjpSimpleTable(scanData.freqList || [], 'Top Freq', [
        { label: 'Rank', field: 'rank', prefix: '#' },
        { label: 'Ticker', field: 'symbol', isTicker: true },
        { label: 'Frequency', field: 'freq', isHighlight: true },
        { label: 'Harga', field: 'price' },
        { label: 'Kenaikan (%)', field: 'changeRaw', isChange: true },
        { label: 'Volume', field: 'volume' },
        { label: 'Value', field: 'value' }
      ]);
    }

    if (activeTab === 'value') {
      return renderBsjpSimpleTable(scanData.valueList || [], 'Top Value', [
        { label: 'Rank', field: 'rank', prefix: '#' },
        { label: 'Ticker', field: 'symbol', isTicker: true },
        { label: 'Value', field: 'value', isHighlight: true },
        { label: 'Harga', field: 'price' },
        { label: 'Kenaikan (%)', field: 'changeRaw', isChange: true },
        { label: 'Volume', field: 'volume' },
        { label: 'Freq', field: 'freq' }
      ]);
    }

    if (activeTab === 'settings') {
      return `
        <div class="sb-bsjp-settings-panel">
          <h3>⚙️ Kustomisasi Filter Screening BSJP</h3>
          <p class="sb-bsjp-settings-desc">
            Ubah parameter screening sesuai selera Anda. Pengaturan ini otomatis tersimpan di browser.
          </p>

          <div class="sb-bsjp-form-group">
            <label for="cfg-gainer-pct">
              Minimal Kenaikan Top Gainer (%):
              <span class="sb-bsjp-label-hint">(Default: &gt; 7.0%)</span>
            </label>
            <div class="sb-bsjp-input-row">
              <input type="number" id="cfg-gainer-pct" step="0.5" min="1" max="35" value="${BSJP_CONFIG.minGainerPct}" />
              <span>%</span>
            </div>
            <small>Nilai ini diekstrak dari dalam tanda kurung pada kolom harga Top Gainer.</small>
          </div>

          <div class="sb-bsjp-form-group">
            <label for="cfg-vol-limit">
              Batas Peringkat Top Volume:
              <span class="sb-bsjp-label-hint">(Default: 20 teratas)</span>
            </label>
            <div class="sb-bsjp-input-row">
              <input type="number" id="cfg-vol-limit" step="1" min="5" max="50" value="${BSJP_CONFIG.topVolLimit}" />
              <span>saham</span>
            </div>
          </div>

          <div class="sb-bsjp-form-group">
            <label for="cfg-freq-limit">
              Batas Peringkat Top Frequency:
              <span class="sb-bsjp-label-hint">(Default: 20 teratas)</span>
            </label>
            <div class="sb-bsjp-input-row">
              <input type="number" id="cfg-freq-limit" step="1" min="5" max="50" value="${BSJP_CONFIG.topFreqLimit}" />
              <span>saham</span>
            </div>
          </div>

          <div class="sb-bsjp-form-group sb-bsjp-checkbox-group">
            <label class="sb-bsjp-checkbox-label">
              <input type="checkbox" id="cfg-req-value" ${BSJP_CONFIG.requireTopValue ? 'checked' : ''} />
              <span><strong>Super Ketat:</strong> Wajib juga masuk Top 20 Value (Turnover)</span>
            </label>
            <small>Jika dicentang, irisan menjadi 4 kategori: Top Gainer + Top Vol + Top Freq + Top Value.</small>
          </div>

          <div class="sb-bsjp-settings-actions">
            <button id="sb-bsjp-save-cfg-btn" class="sb-bsjp-btn-action sb-bsjp-btn-refresh">
              💾 Simpan & Terapkan Filter
            </button>
            <button id="sb-bsjp-reset-cfg-btn" class="sb-bsjp-btn-action sb-bsjp-btn-secondary">
              ↩️ Reset ke Default (7%, 20, 20)
            </button>
          </div>
        </div>
      `;
    }

    return '';
  }

  function renderBsjpSimpleTable(list, categoryName, columns) {
    if (!list || list.length === 0) {
      return `
        <div class="sb-bsjp-empty-state">
          <p>Belum ada data untuk kategori ${categoryName}. Klik tombol Scan Ulang untuk membaca tab.</p>
        </div>
      `;
    }

    return `
      <div class="sb-bsjp-table-wrapper">
        <table class="sb-bsjp-table">
          <thead>
            <tr>
              ${columns.map((c) => `<th>${c.label}</th>`).join('')}
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${list.map((row) => `
              <tr>
                ${columns.map((c) => {
                  let val = row[c.field] !== undefined ? row[c.field] : '-';
                  if (c.prefix) val = `${c.prefix}${val}`;

                  if (c.isTicker) {
                    return `<td><a href="https://stockbit.com/symbol/${row.symbol}" target="_blank" class="sb-table-ticker">${val}</a></td>`;
                  }
                  if (c.isChange) {
                    const isNeg = String(val).trim().startsWith('-') || String(val).trim().startsWith('(-');
                    return `<td><span class="sb-badge-change ${isNeg ? 'sb-badge-change-red' : ''}">${val}</span></td>`;
                  }
                  if (c.isHighlight) {
                    return `<td><strong>${val}</strong></td>`;
                  }
                  return `<td>${val}</td>`;
                }).join('')}
                <td>
                  <a href="https://stockbit.com/symbol/${row.symbol}/chartbit" target="_blank" class="sb-table-action-btn" title="Buka Chartbit">
                    📈 Chart
                  </a>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function setupBsjpModalListeners(overlay, scanData) {
    const closeBtn = overlay.querySelector('#sb-bsjp-btn-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => overlay.remove());
    }

    const modeBtns = overlay.querySelectorAll('.sb-bsjp-mode-btn');
    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.getAttribute('data-mode');
        if (nextMode && nextMode !== activeBsjpMode) {
          activeBsjpMode = nextMode;
          const needsAutoScan = (nextMode === 'loser_foreign' && !scanData.loserForeignTimestamp)
            || (nextMode === 'gainer' && !scanData.timestamp);
          renderBsjpModalContent(overlay, scanData);
          if (needsAutoScan) {
            const nextRescanBtn = overlay.querySelector('#sb-bsjp-btn-rescan');
            if (nextRescanBtn) nextRescanBtn.click();
          }
        }
      });
    });

    const tabBtns = overlay.querySelectorAll('.sb-bsjp-tab-btn');
    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        setActiveBsjpTab(btn.getAttribute('data-tab'));
        renderBsjpModalContent(overlay, scanData);
      });
    });

    const syncBtn = overlay.querySelector('#sb-bsjp-btn-sync');
    if (syncBtn) {
      syncBtn.addEventListener('click', () => {
        syncBsjpToGoogleSheets(scanData, syncBtn, activeBsjpMode);
      });
    }

    const copyBtn = overlay.querySelector('#sb-bsjp-btn-copy');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const isLoserMode = activeBsjpMode === 'loser_foreign';
        const candidates = isLoserMode
          ? (scanData.loserForeignCandidates || [])
          : (scanData.bsjpCandidates || []);
        if (candidates.length === 0) {
          showToast('⚠️ Belum ada kandidat yang lolos untuk disalin.');
          return;
        }
        const text = formatAllBsjpCandidatesForCopy(candidates, activeBsjpMode);
        navigator.clipboard.writeText(text).then(() => {
          showToast(`📋 Berhasil menyalin ${candidates.length} saham (${isLoserMode ? 'Loser x Foreign' : 'BSJP Gainer'})!`);
        }).catch(() => {
          showToast(`📋 Format tersalin:\n${text}`);
        });
      });
    }

    overlay.querySelectorAll('.sb-bsjp-copy-single').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        const sym = btn.getAttribute('data-symbol');
        const list = activeBsjpMode === 'loser_foreign'
          ? (scanData.loserForeignCandidates || [])
          : (scanData.bsjpCandidates || []);
        const item = list.find((c) => c.symbol === sym);
        if (item) {
          const text = formatBsjpCandidateForCopy(item, activeBsjpMode);
          navigator.clipboard.writeText(text).then(() => {
            showToast(`📋 Tersalin:\n${text}`);
          }).catch(() => {
            showToast(`📋 Tersalin: ${item.symbol}`);
          });
        }
      });
    });

    const rescanBtn = overlay.querySelector('#sb-bsjp-btn-rescan');
    const emptyRescanBtn = overlay.querySelector('#sb-empty-rescan-btn');
    const doScan = async () => {
      const progressBar = overlay.querySelector('#sb-bsjp-scan-progress');
      const progressText = overlay.querySelector('#sb-bsjp-progress-text');
      if (progressBar) progressBar.style.display = 'flex';
      if (rescanBtn) rescanBtn.disabled = true;

      try {
        const result = await runActiveBsjpScreening((msg) => {
          if (progressText) progressText.textContent = msg;
        });
        const countFound = activeBsjpMode === 'loser_foreign'
          ? result.loserForeignCandidates.length
          : result.bsjpCandidates.length;
        const modeLabel = activeBsjpMode === 'loser_foreign' ? 'BSJP Loser x Foreign' : 'BSJP Gainer';
        showToast(`🎉 Selesai! Ditemukan ${countFound} saham lolos ${modeLabel}.`);
        renderBsjpModalContent(overlay, result);
      } catch (err) {
        console.error(err);
        showToast(`❌ ${err.message || 'Gagal membaca Movers Stockbit.'}`);
        if (progressBar) progressBar.style.display = 'none';
        if (rescanBtn) rescanBtn.disabled = false;
      }
    };

    if (rescanBtn) rescanBtn.addEventListener('click', doScan);
    if (emptyRescanBtn) emptyRescanBtn.addEventListener('click', doScan);

    // Filter Save / Reset: Mode 1 (BSJP Gainer)
    const saveCfgBtn = overlay.querySelector('#sb-bsjp-save-cfg-btn');
    if (saveCfgBtn) {
      saveCfgBtn.addEventListener('click', () => {
        const gainerVal = parseFloat(overlay.querySelector('#cfg-gainer-pct').value);
        const volVal = parseInt(overlay.querySelector('#cfg-vol-limit').value, 10);
        const freqVal = parseInt(overlay.querySelector('#cfg-freq-limit').value, 10);
        const reqVal = overlay.querySelector('#cfg-req-value').checked;

        if (!isNaN(gainerVal)) BSJP_CONFIG.minGainerPct = gainerVal;
        if (!isNaN(volVal)) BSJP_CONFIG.topVolLimit = volVal;
        if (!isNaN(freqVal)) BSJP_CONFIG.topFreqLimit = freqVal;
        BSJP_CONFIG.requireTopValue = reqVal;

        saveBsjpConfig();
        showToast('✅ Pengaturan filter BSJP Gainer tersimpan! Memulai scan ulang...');
        setActiveBsjpTab('bsjp');
        doScan();
      });
    }

    const resetCfgBtn = overlay.querySelector('#sb-bsjp-reset-cfg-btn');
    if (resetCfgBtn) {
      resetCfgBtn.addEventListener('click', () => {
        BSJP_CONFIG.minGainerPct = 7.0;
        BSJP_CONFIG.topVolLimit = 20;
        BSJP_CONFIG.topFreqLimit = 20;
        BSJP_CONFIG.requireTopValue = false;
        saveBsjpConfig();
        showToast('↩️ Pengaturan BSJP Gainer telah direset ke default.');
        setActiveBsjpTab('settings');
        renderBsjpModalContent(overlay, scanData);
      });
    }

    // Filter Save / Reset: Mode 2 (BSJP Loser x Foreign Buy)
    const saveLfCfgBtn = overlay.querySelector('#sb-bsjp-lf-save-cfg-btn');
    if (saveLfCfgBtn) {
      saveLfCfgBtn.addEventListener('click', () => {
        const dropVal = parseFloat(overlay.querySelector('#cfg-lf-drop-pct').value);
        const loserLimitVal = parseInt(overlay.querySelector('#cfg-lf-loser-limit').value, 10);
        const foreignLimitVal = parseInt(overlay.querySelector('#cfg-lf-foreign-limit').value, 10);
        const reqVol = overlay.querySelector('#cfg-lf-req-volume').checked;
        const reqVal = overlay.querySelector('#cfg-lf-req-value').checked;

        if (!isNaN(dropVal) && dropVal >= 0) BSJP_LOSER_FOREIGN_CONFIG.minLoserDropPct = dropVal;
        if (!isNaN(loserLimitVal) && loserLimitVal >= 5) BSJP_LOSER_FOREIGN_CONFIG.topLoserLimit = loserLimitVal;
        if (!isNaN(foreignLimitVal) && foreignLimitVal >= 5) BSJP_LOSER_FOREIGN_CONFIG.topForeignBuyLimit = foreignLimitVal;
        BSJP_LOSER_FOREIGN_CONFIG.requireTopVolume = reqVol;
        BSJP_LOSER_FOREIGN_CONFIG.requireTopValue = reqVal;

        saveBsjpLoserForeignConfig();
        showToast('✅ Pengaturan filter BSJP Loser x Foreign tersimpan! Memulai scan ulang...');
        setActiveBsjpTab('bsjp');
        doScan();
      });
    }

    const resetLfCfgBtn = overlay.querySelector('#sb-bsjp-lf-reset-cfg-btn');
    if (resetLfCfgBtn) {
      resetLfCfgBtn.addEventListener('click', () => {
        BSJP_LOSER_FOREIGN_CONFIG.minLoserDropPct = 2.0;
        BSJP_LOSER_FOREIGN_CONFIG.topLoserLimit = 75;
        BSJP_LOSER_FOREIGN_CONFIG.topForeignBuyLimit = 75;
        BSJP_LOSER_FOREIGN_CONFIG.requireTopVolume = false;
        BSJP_LOSER_FOREIGN_CONFIG.requireTopValue = false;
        saveBsjpLoserForeignConfig();
        showToast('↩️ Pengaturan BSJP Loser x Foreign telah direset ke default.');
        setActiveBsjpTab('settings');
        renderBsjpModalContent(overlay, scanData);
      });
    }
  }

  // =========================================================================
  // 7. OBSERVER & AUTO-INJECTION CYCLE + POPUP MESSAGE LISTENER
  // =========================================================================
  function runInjectionChecks() {
    injectScreenerFAB();
    injectMoversButtons();
  }

  runInjectionChecks();

  const observer = new MutationObserver(() => {
    runInjectionChecks();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  setInterval(runInjectionChecks, 2500);

  const msgRuntimeApi = (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage)
    ? chrome.runtime
    : ((typeof browser !== 'undefined' && browser.runtime && browser.runtime.onMessage) ? browser.runtime : null);

  if (msgRuntimeApi) {
    msgRuntimeApi.onMessage.addListener((request, sender, sendResponse) => {
      if (request && request.action === 'triggerBsjpScan') {
        runBsjpScreening((msg) => showToast(msg, 1200))
          .then((result) => {
            openBsjpModal(result);
            sendResponse({ success: true, count: result.bsjpCandidates.length });
          })
          .catch((err) => {
            openBsjpModal(lastBsjpScanResult);
            sendResponse({ success: false, error: err.message });
          });
        return true;
      }
    });
  }
})();
