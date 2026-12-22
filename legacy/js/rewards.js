/**
 * Smart Bin - Sponsor Marketplace & Rewards Redemption System (INR Pricing)
 */

class RewardsEngine {
  constructor() {
    this.storageKeyVouchers = "smartbin_user_vouchers";
    this.sponsors = INITIAL_DATA.sponsors;
    this.vouchers = this.loadVouchers();
  }

  loadVouchers() {
    const stored = localStorage.getItem(this.storageKeyVouchers);
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        console.error("Failed to parse vouchers:", e);
      }
    }
    return [];
  }

  saveVouchers() {
    localStorage.setItem(this.storageKeyVouchers, JSON.stringify(this.vouchers));
  }

  init() {
    this.renderSponsorCatalog();
    this.renderVouchersWallet();
    this.bindEvents();
  }

  bindEvents() {
    const closeVoucherModal = document.getElementById("btn-close-voucher-modal");
    if (closeVoucherModal) {
      closeVoucherModal.addEventListener("click", () => {
        document.getElementById("modal-voucher-success").classList.remove("active");
      });
    }

    const copyCodeBtn = document.getElementById("btn-copy-voucher-code");
    if (copyCodeBtn) {
      copyCodeBtn.addEventListener("click", () => {
        const codeText = document.getElementById("modal-display-voucher-code").textContent;
        navigator.clipboard.writeText(codeText).then(() => {
          window.app.showToast("Voucher code copied to clipboard!", "success");
        });
      });
    }
  }

  /**
   * Render partner sponsor cards with INR (₹) pricing
   */
  renderSponsorCatalog() {
    const container = document.getElementById("sponsors-grid-container");
    if (!container) return;

    const currentPoints = window.app ? window.app.user.points : 0;

    container.innerHTML = this.sponsors
      .map((sponsor) => {
        const canAfford = currentPoints >= sponsor.cost;
        const deficit = sponsor.cost - currentPoints;

        return `
        <div class="sponsor-card" style="--accent-color: ${sponsor.accentColor}">
          <div class="sponsor-card-header">
            <div class="sponsor-brand">
              <div class="sponsor-icon-wrapper" style="background-color: ${sponsor.accentColor}18; color: ${sponsor.accentColor}">
                <i class="fa-solid ${sponsor.logo}"></i>
              </div>
              <div>
                <h4 class="sponsor-name">${sponsor.name}</h4>
                <span class="sponsor-category">${sponsor.category}</span>
              </div>
            </div>
            <div class="reward-cost-badge">
              <i class="fa-solid fa-coins"></i> ${sponsor.cost} reco pts
            </div>
          </div>

          <div class="sponsor-card-body">
            <h3 class="reward-title">${sponsor.rewardTitle}</h3>
            <p class="reward-desc">${sponsor.description}</p>
            <div class="sponsor-terms">
              <i class="fa-solid fa-shield-halved"></i> Value: ₹${sponsor.valueInr} | ${sponsor.terms}
            </div>
          </div>

          <div class="sponsor-card-footer">
            ${
              canAfford
                ? `<button class="btn btn-primary btn-redeem w-100" data-sponsor-id="${sponsor.id}">
                     <i class="fa-solid fa-gift"></i> Redeem for ${sponsor.cost} reco pts
                   </button>`
                : `<button class="btn btn-outline btn-disabled w-100" disabled>
                     <i class="fa-solid fa-lock"></i> Need ${deficit} more reco pts
                   </button>`
            }
          </div>
        </div>
      `;
      })
      .join("");

    container.querySelectorAll(".btn-redeem").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sponsorId = btn.dataset.sponsorId;
        this.promptRedemption(sponsorId);
      });
    });
  }

  /**
   * Execute reco points redemption
   */
  async promptRedemption(sponsorId) {
    const sponsor = this.sponsors.find((s) => s.id === sponsorId);
    if (!sponsor) return;

    const user = window.app.user;
    if (user.points < sponsor.cost) {
      window.app.showToast(`Insufficient reco points. You need ${sponsor.cost} reco points.`, "warning");
      return;
    }

    const confirmed = confirm(
      `Confirm redemption:\n\nReward: ${sponsor.rewardTitle}\nSponsor: ${sponsor.name}\nValue: ₹${sponsor.valueInr}\nPoints required: ${sponsor.cost} reco points\nYour current balance: ${user.points} reco points\nRemaining balance: ${user.points - sponsor.cost} reco points`
    );

    if (!confirmed) return;

    // Deduct points
    window.app.deductPoints(sponsor.cost, `Redeemed ${sponsor.rewardTitle}`);

    // Generate unique Indian brand voucher code
    const randomHex = Math.random().toString(36).substring(2, 6).toUpperCase();
    const voucherCode = `INR-${sponsor.name.slice(0, 3).toUpperCase()}-${randomHex}`;

    const newVoucher = {
      id: "vch_" + Date.now(),
      voucherCode,
      sponsorId: sponsor.id,
      sponsorName: sponsor.name,
      rewardTitle: sponsor.rewardTitle,
      category: sponsor.category,
      valueInr: sponsor.valueInr,
      cost: sponsor.cost,
      timestamp: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 30 * 86400 * 1000).toISOString(),
      storageTarget: "localhost"
    };

    this.vouchers.unshift(newVoucher);
    this.saveVouchers();
    this.renderVouchersWallet();
    this.renderSponsorCatalog();

    this.displayVoucherSuccessModal(newVoucher, sponsor);
  }

  displayVoucherSuccessModal(voucher, sponsor) {
    const modal = document.getElementById("modal-voucher-success");
    if (!modal) return;

    document.getElementById("modal-display-voucher-code").textContent = voucher.voucherCode;
    document.getElementById("modal-display-sponsor-name").textContent = `${sponsor.name} (Worth ₹${sponsor.valueInr})`;
    document.getElementById("modal-display-reward-title").textContent = sponsor.rewardTitle;
    document.getElementById("modal-display-terms").textContent = sponsor.terms;

    modal.classList.add("active");
  }

  renderVouchersWallet() {
    const container = document.getElementById("vouchers-wallet-list");
    const emptyState = document.getElementById("vouchers-empty-state");
    const walletCount = document.getElementById("wallet-vouchers-count");

    if (!container) return;

    if (walletCount) {
      walletCount.textContent = `${this.vouchers.length} Active Vouchers`;
    }

    if (this.vouchers.length === 0) {
      container.innerHTML = "";
      if (emptyState) emptyState.style.display = "block";
      return;
    }

    if (emptyState) emptyState.style.display = "none";

    container.innerHTML = this.vouchers
      .map((vch) => {
        const expDate = new Date(vch.expiresAt).toLocaleDateString("en-IN", {
          month: "short",
          day: "numeric",
          year: "numeric"
        });

        return `
        <div class="voucher-wallet-card">
          <div class="voucher-left">
            <span class="voucher-sponsor-pill">${vch.sponsorName} • ₹${vch.valueInr || 50} Value</span>
            <h4 class="voucher-title">${vch.rewardTitle}</h4>
            <div class="voucher-expiry"><i class="fa-regular fa-clock"></i> Valid until: ${expDate}</div>
          </div>
          <div class="voucher-right">
            <div class="voucher-code-box">
              <code>${vch.voucherCode}</code>
            </div>
            <button class="btn btn-sm btn-secondary btn-copy-inline" data-code="${vch.voucherCode}">
              <i class="fa-regular fa-copy"></i> Copy Code
            </button>
          </div>
        </div>
      `;
      })
      .join("");

    container.querySelectorAll(".btn-copy-inline").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigator.clipboard.writeText(btn.dataset.code).then(() => {
          window.app.showToast("Copied voucher code: " + btn.dataset.code, "success");
        });
      });
    });
  }
}

window.rewardsEngine = new RewardsEngine();
