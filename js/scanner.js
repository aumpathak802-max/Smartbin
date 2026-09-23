/**
 * Smart Bin - QR Code Scanner & Simulator Engine
 * Configured for:
 * - Plastic: 5 reco points for each bottle
 * - Tin: 10 reco points for each tin
 * - Paper: 10 reco points for each 100 gm waste
 * - Data stored on localhost
 */

class SmartBinScanner {
  constructor() {
    this.html5QrCode = null;
    this.isScanning = false;
    this.activeCameraId = null;
    this.availableCameras = [];
    this.scanCooldown = false;
  }

  init() {
    this.bindEvents();
    this.renderSimulatorChips();
  }

  bindEvents() {
    const startBtn = document.getElementById("btn-start-scanner");
    const stopBtn = document.getElementById("btn-stop-scanner");
    const cameraSelect = document.getElementById("scanner-camera-select");
    const fileInput = document.getElementById("qr-file-input");

    if (startBtn) startBtn.addEventListener("click", () => this.startLiveScanner());
    if (stopBtn) stopBtn.addEventListener("click", () => this.stopLiveScanner());
    if (cameraSelect) {
      cameraSelect.addEventListener("change", (e) => {
        this.activeCameraId = e.target.value;
        if (this.isScanning) {
          this.stopLiveScanner().then(() => this.startLiveScanner());
        }
      });
    }

    if (fileInput) {
      fileInput.addEventListener("change", (e) => this.handleFileUpload(e));
    }
  }

  async startLiveScanner() {
    if (this.isScanning) return;

    const startBtn = document.getElementById("btn-start-scanner");
    const stopBtn = document.getElementById("btn-stop-scanner");
    const cameraSelect = document.getElementById("scanner-camera-select");
    const statusText = document.getElementById("scanner-status-text");

    if (!window.Html5Qrcode) {
      this.showToast("QR Scanner library loading... please retry in 2 seconds.", "warning");
      return;
    }

    try {
      if (statusText) statusText.textContent = "Requesting camera permissions...";

      if (!this.html5QrCode) {
        this.html5QrCode = new Html5Qrcode("qr-reader");
      }

      if (this.availableCameras.length === 0) {
        const devices = await Html5Qrcode.getCameras();
        if (devices && devices.length) {
          this.availableCameras = devices;
          cameraSelect.innerHTML = devices
            .map(
              (dev) =>
                `<option value="${dev.id}">${dev.label || `Camera ${cameraSelect.options.length + 1}`}</option>`
            )
            .join("");
          cameraSelect.style.display = devices.length > 1 ? "inline-block" : "none";
          const backCam = devices.find((d) => d.label.toLowerCase().includes("back") || d.label.toLowerCase().includes("rear"));
          this.activeCameraId = backCam ? backCam.id : devices[0].id;
          cameraSelect.value = this.activeCameraId;
        } else {
          throw new Error("No camera detected on this device.");
        }
      }

      const cameraId = this.activeCameraId || { facingMode: "environment" };

      await this.html5QrCode.start(
        cameraId,
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0
        },
        (decodedText, decodedResult) => {
          this.onScanSuccess(decodedText, decodedResult);
        },
        (errorMessage) => {
          // ignore background frame decode misses
        }
      );

      this.isScanning = true;
      if (startBtn) startBtn.style.display = "none";
      if (stopBtn) stopBtn.style.display = "inline-flex";
      if (statusText) statusText.innerHTML = '<span class="status-live-dot"></span> Camera live: Scan Smart Bin QR code';
    } catch (err) {
      console.error("Camera startup error:", err);
      if (statusText) statusText.textContent = "Camera access unavailable. Use 1-click test buttons below.";
      this.showToast("Camera error: " + (err.message || "Permission not granted. Please use the simulator!"), "error");
    }
  }

  async stopLiveScanner() {
    if (!this.html5QrCode || !this.isScanning) return;
    try {
      await this.html5QrCode.stop();
      this.isScanning = false;
      const startBtn = document.getElementById("btn-start-scanner");
      const stopBtn = document.getElementById("btn-stop-scanner");
      const statusText = document.getElementById("scanner-status-text");

      if (startBtn) startBtn.style.display = "inline-flex";
      if (stopBtn) stopBtn.style.display = "none";
      if (statusText) statusText.textContent = "Camera paused. Click Start Camera to scan.";
    } catch (err) {
      console.error("Error stopping camera:", err);
    }
  }

  async handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (!this.html5QrCode) {
      this.html5QrCode = new Html5Qrcode("qr-reader");
    }

    try {
      this.showToast("Analyzing uploaded QR code image...", "info");
      const decodedText = await this.html5QrCode.scanFile(file, true);
      this.onScanSuccess(decodedText);
    } catch (err) {
      this.showToast("No valid Smart Bin QR code found in photo.", "error");
    } finally {
      event.target.value = "";
    }
  }

  onScanSuccess(decodedText) {
    if (this.scanCooldown) return;
    this.scanCooldown = true;

    this.triggerHapticFeedback();

    const parsedData = this.parseQRContent(decodedText);
    if (!parsedData) {
      this.showToast("Scanned QR is not a valid Smart Bin tag.", "warning");
      setTimeout(() => { this.scanCooldown = false; }, 2000);
      return;
    }

    // Pass data to app controller
    window.app.processDisposalScan(parsedData);

    setTimeout(() => {
      this.scanCooldown = false;
    }, 2500);
  }

  /**
   * Parse Smart Bin QR code content with exact points rules:
   * 1. Plastic: 5 reco points per bottle
   * 2. Tin: 10 reco points per tin
   * 3. Paper: 10 reco points each 100 gm waste
   */
  parseQRContent(rawText) {
    try {
      let obj = null;
      if (rawText.trim().startsWith("{") && rawText.trim().endsWith("}")) {
        obj = JSON.parse(rawText);
      } else if (rawText.startsWith("SMARTBIN:")) {
        const parts = rawText.split(":");
        obj = {
          binId: parts[1] || "BIN-MUMBAI-01",
          itemType: parts[2] || "plastic_bottle",
          weightGrams: parseInt(parts[3], 10) || 0,
          quantity: parseInt(parts[3], 10) || 1
        };
      } else {
        obj = {
          binId: "BIN-MUMBAI-01",
          itemType: "plastic_bottle",
          quantity: 1
        };
      }

      return this.normalizePayload(obj);
    } catch (e) {
      console.warn("Failed to parse QR content:", e);
      return null;
    }
  }

  normalizePayload(obj) {
    const rawType = (obj.itemType || obj.item || "plastic_bottle").toLowerCase();
    let category = "Plastic";
    let itemName = "Plastic Bottle (PET)";
    let points = 5;
    let co2 = 0.08;

    const binConfig = INITIAL_DATA.bins.find((b) => b.id === obj.binId) || INITIAL_DATA.bins[0];

    if (rawType.includes("tin") || rawType.includes("can") || rawType.includes("metal")) {
      category = "Tin";
      const qty = parseInt(obj.quantity, 10) || 1;
      points = qty * 10; // 10 reco points per tin
      itemName = `Tin Waste / Can [${qty} unit${qty > 1 ? 's' : ''}]`;
      co2 = parseFloat((qty * 0.22).toFixed(2));
    } else if (rawType.includes("paper") || rawType.includes("cardboard")) {
      category = "Paper";
      const weightGm = parseInt(obj.weightGrams || obj.weightG || 100, 10);
      // 10 reco points each 100 gm waste
      const units100g = Math.max(1, Math.floor(weightGm / 100));
      points = units100g * 10;
      itemName = `Paper Waste (${weightGm} gm)`;
      co2 = parseFloat((units100g * 0.12).toFixed(2));
    } else {
      // Plastic bottle
      category = "Plastic";
      const qty = parseInt(obj.quantity, 10) || 1;
      points = qty * 5; // 5 reco points per bottle
      itemName = `Plastic Bottle (PET) [${qty} bottle${qty > 1 ? 's' : ''}]`;
      co2 = parseFloat((qty * 0.08).toFixed(2));
    }

    return {
      binId: obj.binId || binConfig.id,
      binName: binConfig.name,
      itemName: itemName,
      category: category,
      points: points,
      co2SavedKg: co2,
      timestamp: new Date().toISOString()
    };
  }

  triggerHapticFeedback() {
    if (navigator.vibrate) {
      navigator.vibrate([100, 50, 100]);
    }
  }

  showToast(msg, type = "info") {
    if (window.app && window.app.showToast) {
      window.app.showToast(msg, type);
    }
  }

  /**
   * Render interactive simulator buttons
   */
  renderSimulatorChips() {
    const container = document.getElementById("simulator-chips-container");
    if (!container) return;

    container.innerHTML = INITIAL_DATA.sampleQRCodes
      .map((item, index) => {
        let icon = "fa-recycle";
        let categoryColor = "#0284c7";
        if (item.item === "plastic_bottle") {
          icon = "fa-bottle-water";
          categoryColor = "#0284c7";
        } else if (item.item === "tin_can") {
          icon = "fa-cubes-stacked";
          categoryColor = "#f59e0b";
        } else if (item.item === "paper_waste") {
          icon = "fa-newspaper";
          categoryColor = "#10b981";
        }

        return `
        <button class="sim-chip-btn" data-index="${index}" style="border-left: 4px solid ${categoryColor}">
          <div>
            <div style="font-weight: 700; display:flex; align-items:center; gap:0.4rem;">
              <i class="fa-solid ${icon}" style="color: ${categoryColor}"></i>
              <span>${item.label}</span>
            </div>
            <div style="font-size: 0.72rem; color: var(--text-muted); margin-top: 0.2rem;">
              Rule: ${item.note}
            </div>
          </div>
          <span class="chip-bin">${item.binId}</span>
        </button>
      `;
      })
      .join("");

    container.querySelectorAll(".sim-chip-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const index = parseInt(btn.dataset.index, 10);
        const item = INITIAL_DATA.sampleQRCodes[index];
        const payloadString = JSON.stringify({
          binId: item.binId,
          itemType: item.item,
          quantity: item.quantity || 1,
          weightGrams: item.weightGrams || 0,
          generated: new Date().toISOString()
        });

        this.onScanSuccess(payloadString);
      });
    });
  }
}

window.smartBinScanner = new SmartBinScanner();
