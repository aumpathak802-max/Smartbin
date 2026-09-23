/**
 * Smart Bin - Disposal History & Audit Ledger (Localhost Storage)
 * Tracks Plastic, Tin, and Paper waste with exact dates and timestamps
 */

class DisposalHistory {
  constructor() {
    this.storageKey = "smartbin_disposal_history";
    this.records = this.loadHistory();
    this.filterCategory = "ALL";
    this.searchQuery = "";
  }

  loadHistory() {
    const stored = localStorage.getItem(this.storageKey);
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        console.error("Failed to parse history:", e);
      }
    }
    // Return sample initial history records
    localStorage.setItem(this.storageKey, JSON.stringify(INITIAL_HISTORY));
    return [...INITIAL_HISTORY];
  }

  saveHistory() {
    localStorage.setItem(this.storageKey, JSON.stringify(this.records));
  }

  addRecord(disposalData) {
    const newRecord = {
      id: "disp_" + Date.now(),
      timestamp: disposalData.timestamp || new Date().toISOString(),
      binId: disposalData.binId,
      binName: disposalData.binName,
      itemName: disposalData.itemName,
      category: disposalData.category,
      points: disposalData.points,
      co2SavedKg: disposalData.co2SavedKg,
      storageTarget: "localhost"
    };

    // Prepend to top of list
    this.records.unshift(newRecord);
    this.saveHistory();
    this.renderHistoryTable();
    return newRecord;
  }

  getFilteredRecords() {
    return this.records.filter((rec) => {
      const matchesCategory =
        this.filterCategory === "ALL" ||
        (rec.category || "").toUpperCase() === this.filterCategory.toUpperCase();

      const query = this.searchQuery.toLowerCase();
      const matchesSearch =
        !query ||
        rec.itemName.toLowerCase().includes(query) ||
        (rec.binName && rec.binName.toLowerCase().includes(query)) ||
        (rec.binId && rec.binId.toLowerCase().includes(query)) ||
        (rec.category && rec.category.toLowerCase().includes(query));

      return matchesCategory && matchesSearch;
    });
  }

  init() {
    this.bindEvents();
    this.renderHistoryTable();
  }

  bindEvents() {
    const filterSelect = document.getElementById("history-category-filter");
    const searchInput = document.getElementById("history-search-input");
    const exportBtn = document.getElementById("btn-export-history");
    const clearBtn = document.getElementById("btn-clear-history");

    if (filterSelect) {
      filterSelect.addEventListener("change", (e) => {
        this.filterCategory = e.target.value;
        this.renderHistoryTable();
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        this.searchQuery = e.target.value.trim();
        this.renderHistoryTable();
      });
    }

    if (exportBtn) {
      exportBtn.addEventListener("click", () => this.exportToCSV());
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        if (confirm("Reset disposal history to default demo records?")) {
          this.records = [...INITIAL_HISTORY];
          this.saveHistory();
          this.renderHistoryTable();
          if (window.app && window.app.showToast) {
            window.app.showToast("Disposal history has been reset.", "info");
          }
        }
      });
    }
  }

  formatDateTime(isoString) {
    if (!isoString) return "-";
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return isoString;

    const dateOptions = { month: "short", day: "numeric", year: "numeric" };
    const timeOptions = { hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true };

    const formattedDate = date.toLocaleDateString("en-IN", dateOptions);
    const formattedTime = date.toLocaleTimeString("en-IN", timeOptions);

    return { formattedDate, formattedTime };
  }

  renderHistoryTable() {
    const tbody = document.getElementById("history-table-body");
    const emptyState = document.getElementById("history-empty-state");
    const counterBadge = document.getElementById("history-total-count");

    if (!tbody) return;

    const filtered = this.getFilteredRecords();

    if (counterBadge) {
      counterBadge.textContent = `${filtered.length} records`;
    }

    if (filtered.length === 0) {
      tbody.innerHTML = "";
      if (emptyState) emptyState.style.display = "block";
      return;
    }

    if (emptyState) emptyState.style.display = "none";

    tbody.innerHTML = filtered
      .map((item) => {
        const { formattedDate, formattedTime } = this.formatDateTime(item.timestamp);
        const categoryClass = (item.category || "General").toLowerCase();

        return `
        <tr>
          <td class="history-cell-datetime">
            <div class="date-main"><i class="fa-regular fa-calendar"></i> ${formattedDate}</div>
            <div class="time-sub"><i class="fa-regular fa-clock"></i> ${formattedTime}</div>
          </td>
          <td class="history-cell-item">
            <div class="item-name-bold">${item.itemName}</div>
            <span class="category-pill pill-${categoryClass}">${item.category}</span>
          </td>
          <td class="history-cell-bin">
            <div class="bin-title">${item.binName || "Smart Bin Station"}</div>
            <code class="bin-code">${item.binId}</code>
          </td>
          <td class="history-cell-points">
            <span class="pts-gain">+${item.points} reco pts</span>
            <div class="co2-sub"><i class="fa-solid fa-leaf"></i> -${item.co2SavedKg}kg CO₂</div>
          </td>
          <td class="history-cell-cloud">
            <span class="badge-status badge-localhost" title="Stored securely on Localhost"><i class="fa-solid fa-hard-drive"></i> Localhost</span>
          </td>
        </tr>
      `;
      })
      .join("");
  }

  exportToCSV() {
    if (this.records.length === 0) {
      alert("No disposal history records to export.");
      return;
    }

    const headers = ["ID", "Date", "Time", "Item Name", "Category", "Bin ID", "Bin Name", "Reco Points Earned", "CO2 Saved (kg)", "Storage"];
    const rows = this.records.map((r) => {
      const dt = new Date(r.timestamp);
      return [
        `"${r.id}"`,
        `"${dt.toLocaleDateString('en-IN')}"`,
        `"${dt.toLocaleTimeString('en-IN')}"`,
        `"${r.itemName.replace(/"/g, '""')}"`,
        `"${r.category}"`,
        `"${r.binId}"`,
        `"${(r.binName || '').replace(/"/g, '""')}"`,
        r.points,
        r.co2SavedKg,
        "Localhost"
      ];
    });

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `smartbin_localhost_history_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

window.disposalHistory = new DisposalHistory();
