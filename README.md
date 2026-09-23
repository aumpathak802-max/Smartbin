<<<<<<< HEAD
# 🌱 Smart Bin — Eco Reco Points & Waste Management Platform

A web application for the **Smart Bin** eco-initiative that records waste disposals with exact date/time timestamps, rewards users with **reco points** for **Plastic**, **Tin**, and **Paper** waste, provides rewards priced in **Indian Rupees (₹ INR)**, and stores all data securely on **localhost**.

---

## ♻️ Waste Rules & Reco Points Allocation

Only the following 3 categories are accepted:

| Waste Category | Reco Points Rule | Equivalent CO₂ Saved |
| :--- | :--- | :--- |
| 🍼 **Plastic Waste** | **5 reco points** for each bottle | 0.08 kg CO₂ |
| 🥫 **Tin Waste** | **10 reco points** for each tin / metal can | 0.22 kg CO₂ |
| 📄 **Paper Waste** | **10 reco points** for each 100 gm waste | 0.12 kg CO₂ |

---

## 🎁 Sponsor Rewards & Vouchers (INR ₹ Only)

Users can redeem their reco points for vouchers from partner brands:

- ☕ **Chai & Brew Cafe**: Free Special Masala Chai / Filter Coffee (Worth ₹50) $\rightarrow$ **50 reco pts**
- 🛒 **EcoBazaar Superstore**: ₹50 Off Zero-Waste Groceries $\rightarrow$ **80 reco pts**
- 🚇 **City Metro & Bus Transit**: ₹30 Travel Pass / Smart Card Credit $\rightarrow$ **60 reco pts**
- 👕 **Vriksh Eco Apparel**: ₹100 Off Organic Cotton & Khadi Wear $\rightarrow$ **120 reco pts**
- 📚 **Kagaz Recycled Stationery**: ₹75 Off Recycled Notebook & Seed Pencil $\rightarrow$ **90 reco pts**
- ☀️ **Surya Urja Clean Tech**: ₹200 Discount on Portable Solar Chargers $\rightarrow$ **200 reco pts**

---

## 🏠 Localhost Data Storage

All data is stored directly on your **Localhost**:
1. **Persistent Browser Storage**: User profile (`smartbin_user_profile`), disposal timestamps (`smartbin_disposal_history`), and active coupons (`smartbin_user_vouchers`) are saved in `localStorage`.
2. **Local Python Server**: Included `server.py` runs a lightweight HTTP server at `http://localhost:8000` with local file persistence in `localhost_db.json`.

---

## 🚀 How to Run the Website on Localhost

### 1. Launch with the Included Localhost Server (Recommended)
Open PowerShell or Command Prompt in the project directory:
```powershell
cd "c:\Users\lenovo\OneDrive\Desktop\Smart bin"
python server.py
```
Then open your browser at:
👉 **[http://localhost:8000](http://localhost:8000)**

### 2. Direct File Launch
Double-click `index.html` in Windows Explorer to open it in Chrome, Edge, or Firefox!

---

## 📁 Project Structure

```
Smart bin/
├── index.html              # Main Single Page Application (SPA)
├── server.py               # Localhost web & API server (Python 3)
├── README.md               # Documentation & setup guide
├── css/
│   └── style.css           # Modern eco-tech styling & mobile responsiveness
├── js/
│   ├── data.js             # Waste types, INR sponsor catalog & seed history
│   ├── scanner.js          # QR Scanner (camera + 1-click waste simulator)
│   ├── history.js          # Disposal log with timestamps & CSV export
│   ├── rewards.js          # INR (₹) vouchers & redemption engine
│   └── app.js              # State manager & reco points calculator
└── aws/                    # (Optional) AWS Cloud deployment files if needed
```

---

## 📷 Testing the QR Scanner Without a Physical Bin

1. Navigate to the **Scan QR** tab.
2. In the **Instant Waste Deposit Simulator** panel on the right, click any test button:
   - 🍼 *1 Plastic Bottle (+5 reco pts)*
   - 🍼 *2 Plastic Bottles (+10 reco pts)*
   - 🥫 *1 Tin Can (+10 reco pts)*
   - 📄 *Paper Waste (100 gm) (+10 reco pts)*
   - 📄 *Paper Waste (200 gm) (+20 reco pts)*
   - 📄 *Paper Waste (500 gm) (+50 reco pts)*
3. Watch the celebration pop-up award points, record the date and time, and instantly update your balance and history!
=======
# Smartbin
>>>>>>> 378bc5e23cea8d7c9248b2ab92891bc35706a4c2
