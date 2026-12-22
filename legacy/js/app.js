/**
 * Smart Bin - Main Application Controller (Localhost Storage Edition)
 * Plastic (5 reco pts), Tin (10 reco pts), Paper (10 reco pts / 100 gm)
 */

class SmartBinApp {
  constructor() {
    this.storageKeyUser = "smartbin_user_profile";
    this.user = this.loadUser();
    this.activeTab = "dashboard";
  }

  loadUser() {
    const saved = localStorage.getItem(this.storageKeyUser);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse user profile:", e);
      }
    }
    localStorage.setItem(this.storageKeyUser, JSON.stringify(INITIAL_DATA.user));
    return { ...INITIAL_DATA.user };
  }

  saveUser() {
    localStorage.setItem(this.storageKeyUser, JSON.stringify(this.user));
    this.updateUserUI();
  }

  init() {
    this.bindNavigation();
    this.bindProfileControls();
    this.updateUserUI();

    // Initialize submodules
    if (window.smartBinScanner) window.smartBinScanner.init();
    if (window.disposalHistory) window.disposalHistory.init();
    if (window.rewardsEngine) window.rewardsEngine.init();

    // Check if URL has tab hash
    const hash = window.location.hash.replace("#", "");
    if (["dashboard", "scanner", "history", "rewards", "rules"].includes(hash)) {
      this.switchTab(hash);
    }
  }

  bindNavigation() {
    const navButtons = document.querySelectorAll("[data-nav-target]");
    navButtons.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        const targetTab = btn.getAttribute("data-nav-target");
        this.switchTab(targetTab);
      });
    });

    const hamburger = document.getElementById("btn-mobile-nav-toggle");
    const navLinks = document.getElementById("main-nav-links");
    if (hamburger && navLinks) {
      hamburger.addEventListener("click", () => {
        navLinks.classList.toggle("mobile-open");
      });
    }
  }

  switchTab(tabId) {
    this.activeTab = tabId;
    window.location.hash = tabId;

    document.querySelectorAll("[data-nav-target]").forEach((el) => {
      el.classList.toggle("active", el.getAttribute("data-nav-target") === tabId);
    });

    const navLinks = document.getElementById("main-nav-links");
    if (navLinks) navLinks.classList.remove("mobile-open");

    document.querySelectorAll(".tab-pane").forEach((pane) => {
      pane.classList.remove("active");
    });
    const targetPane = document.getElementById(`pane-${tabId}`);
    if (targetPane) targetPane.classList.add("active");

    if (tabId !== "scanner" && window.smartBinScanner && window.smartBinScanner.isScanning) {
      window.smartBinScanner.stopLiveScanner();
    }

    if (tabId === "history" && window.disposalHistory) {
      window.disposalHistory.renderHistoryTable();
    }

    if (tabId === "rewards" && window.rewardsEngine) {
      window.rewardsEngine.renderSponsorCatalog();
      window.rewardsEngine.renderVouchersWallet();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /**
   * Process a successful QR scan according to waste rules:
   * - Plastic: 5 reco points
   * - Tin: 10 reco points
   * - Paper: 10 reco points per 100 gm
   */
  processDisposalScan(disposalData) {
    const pointsToAdd = disposalData.points || 5;
    const co2Saved = disposalData.co2SavedKg || 0.1;

    // 1. Update user profile reco points & statistics
    this.user.points += pointsToAdd;
    this.user.itemsRecycled += 1;
    this.user.co2SavedKg = parseFloat((this.user.co2SavedKg + co2Saved).toFixed(2));
    this.calculateEcoTier();
    this.saveUser();

    // 2. Add to disposal history ledger stored on localhost
    const historyRecord = window.disposalHistory.addRecord({
      ...disposalData,
      storageTarget: "localhost"
    });

    // 3. Trigger celebration modal & toast
    this.showScanSuccessNotification(disposalData, pointsToAdd);
    this.showToast(`🎉 +${pointsToAdd} reco points saved to Localhost!`, "success");

    // 4. Refresh UI components
    this.updateUserUI();
    if (window.rewardsEngine) window.rewardsEngine.renderSponsorCatalog();
  }

  calculateEcoTier() {
    const pts = this.user.points;
    if (pts >= 300) {
      this.user.tier = "Earth Champion 🌟";
    } else if (pts >= 150) {
      this.user.tier = "Eco Warrior 🛡️";
    } else if (pts >= 60) {
      this.user.tier = "Green Guardian 🌱";
    } else {
      this.user.tier = "Eco Rookie 🍃";
    }
  }

  deductPoints(amount, reason = "Redemption") {
    if (this.user.points >= amount) {
      this.user.points -= amount;
      this.calculateEcoTier();
      this.saveUser();
      this.updateUserUI();
      return true;
    }
    return false;
  }

  updateUserUI() {
    const ptsEls = document.querySelectorAll(".ui-user-points");
    ptsEls.forEach((el) => {
      el.textContent = this.user.points.toLocaleString();
    });

    const nameEls = document.querySelectorAll(".ui-user-name");
    nameEls.forEach((el) => {
      el.textContent = this.user.name;
    });

    const emailEls = document.querySelectorAll(".ui-user-email");
    emailEls.forEach((el) => {
      el.textContent = this.user.email;
    });

    const tierEls = document.querySelectorAll(".ui-user-tier");
    tierEls.forEach((el) => {
      el.textContent = this.user.tier;
    });

    const co2Els = document.querySelectorAll(".ui-user-co2");
    co2Els.forEach((el) => {
      el.textContent = `${this.user.co2SavedKg} kg`;
    });

    const itemsEls = document.querySelectorAll(".ui-user-items");
    itemsEls.forEach((el) => {
      el.textContent = this.user.itemsRecycled;
    });

    const streakEls = document.querySelectorAll(".ui-user-streak");
    streakEls.forEach((el) => {
      el.textContent = `${this.user.streakDays} Days`;
    });
  }

  showScanSuccessNotification(disposalData, points) {
    const modal = document.getElementById("modal-scan-celebration");
    if (!modal) {
      this.showToast(`🎉 +${points} reco points! Deposited: ${disposalData.itemName}`, "success");
      return;
    }

    document.getElementById("modal-scan-points-pts").textContent = `+${points} reco pts`;
    document.getElementById("modal-scan-item-name").textContent = disposalData.itemName;
    document.getElementById("modal-scan-bin-name").textContent = `${disposalData.binName} (${disposalData.binId})`;
    document.getElementById("modal-scan-co2-saved").textContent = `${disposalData.co2SavedKg} kg CO₂`;

    modal.classList.add("active");

    const closeBtn = document.getElementById("btn-close-celebration");
    if (closeBtn) {
      closeBtn.onclick = () => modal.classList.remove("active");
    }
  }

  bindProfileControls() {
    const editBtn = document.getElementById("btn-edit-profile");
    if (editBtn) {
      editBtn.addEventListener("click", () => {
        const newName = prompt("Enter your name:", this.user.name);
        if (newName && newName.trim()) {
          this.user.name = newName.trim();
          this.saveUser();
          this.showToast("User profile updated!", "success");
        }
      });
    }
  }

  showToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;

    let icon = "fa-circle-info";
    if (type === "success") icon = "fa-circle-check";
    if (type === "warning") icon = "fa-triangle-exclamation";
    if (type === "error") icon = "fa-circle-xmark";

    toast.innerHTML = `
      <i class="fa-solid ${icon}"></i>
      <span class="toast-message">${message}</span>
      <button class="toast-close">&times;</button>
    `;

    toast.querySelector(".toast-close").onclick = () => {
      toast.remove();
    };

    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add("toast-fadeout");
      setTimeout(() => toast.remove(), 400);
    }, 4500);
  }
}

// Global bootstrap
window.addEventListener("DOMContentLoaded", () => {
  window.app = new SmartBinApp();
  window.app.init();
});
