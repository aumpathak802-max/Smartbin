/**
 * Smart Bin - Initial Seed Data & Configurations
 * Configured for INR (₹) and specific items:
 * - Plastic Bottle: 5 reco points per bottle
 * - Tin: 10 reco points per tin
 * - Paper Waste: 10 reco points per 100 gm waste
 * Data Stored on Localhost
 */

const INITIAL_DATA = {
  user: {
    id: "usr_eco_" + Math.random().toString(36).substr(2, 6),
    name: "Aarav Sharma",
    email: "aarav.sharma@smartbin.in",
    avatar: "🌱",
    points: 85, // reco points
    co2SavedKg: 4.6,
    itemsRecycled: 11,
    streakDays: 4,
    tier: "Green Guardian"
  },

  // Only Plastic, Tin, and Paper are supported
  itemTypes: [
    {
      id: "plastic_bottle",
      name: "Plastic Bottle (PET)",
      category: "Plastic",
      points: 5, // 5 reco points per bottle
      unit: "bottle",
      co2: 0.08,
      icon: "fa-bottle-water",
      color: "#0284c7"
    },
    {
      id: "tin_can",
      name: "Tin Waste / Can",
      category: "Tin",
      points: 10, // 10 reco points per tin
      unit: "tin",
      co2: 0.22,
      icon: "fa-cubes-stacked",
      color: "#f59e0b"
    },
    {
      id: "paper_waste",
      name: "Paper / Cardboard Waste",
      category: "Paper",
      points: 10, // 10 reco points per 100 gm
      unit: "100 gm",
      ratePer100g: 10,
      co2: 0.12,
      icon: "fa-newspaper",
      color: "#10b981"
    }
  ],

  bins: [
    { id: "BIN-MUMBAI-01", name: "Metro Gate Green Chute", location: "Andheri Station, East Concourse" },
    { id: "BIN-DELHI-04", name: "Connaught Place Smart Kiosk", location: "Inner Circle, Block B" },
    { id: "BIN-BLR-08", name: "Tech Park Eco Station", location: "Electronic City Phase 1" },
    { id: "BIN-CAMPUS-02", name: "University Green Hub", location: "Central Cafeteria Zone" }
  ],

  // Sponsors with Indian Rupee (₹ INR) vouchers & rewards
  sponsors: [
    {
      id: "sp-greencafe",
      name: "Chai & Brew Cafe",
      category: "Food & Beverage",
      logo: "fa-mug-hot",
      accentColor: "#059669",
      rewardTitle: "Free Special Masala Chai / Filter Coffee",
      description: "Enjoy 1 handcrafted organic tea or hot filter coffee (Worth ₹50).",
      cost: 50, // 50 reco points
      valueInr: 50,
      terms: "Valid at all outlets for 30 days. Show voucher code at billing counter.",
      sponsorBio: "Promoting 100% biodegradable cups and zero-waste cafes."
    },
    {
      id: "sp-ecomart",
      name: "EcoBazaar Superstore",
      category: "Groceries & Daily Essentials",
      logo: "fa-cart-shopping",
      accentColor: "#16a34a",
      rewardTitle: "₹50 Discount Coupon",
      description: "Get ₹50 off on purchases above ₹200 on sustainable organic produce.",
      cost: 80, // 80 reco points
      valueInr: 50,
      terms: "Applicable in-store and online across fresh groceries and package-free goods.",
      sponsorBio: "India's zero-waste bulk organic grocery chain."
    },
    {
      id: "sp-transit",
      name: "City Metro & Bus Transit",
      category: "Public Transport",
      logo: "fa-train-subway",
      accentColor: "#0284c7",
      rewardTitle: "₹30 Metro / Bus Travel Credit",
      description: "Top-up smart card or get a ₹30 travel voucher on city transport.",
      cost: 60, // 60 reco points
      valueInr: 30,
      terms: "Recharge credit valid on city metro smartcards and electric bus passes.",
      sponsorBio: "Supporting green urban commuting to lower vehicle emissions."
    },
    {
      id: "sp-khadi",
      name: "Vriksh Eco Apparel",
      category: "Clothing & Handloom",
      logo: "fa-shirt",
      accentColor: "#ea580c",
      rewardTitle: "₹100 Off Organic Cotton & Khadi Wear",
      description: "Get ₹100 instant discount on eco-friendly natural cotton apparel.",
      cost: 120, // 120 reco points
      valueInr: 100,
      terms: "Valid on orders above ₹499. One coupon per purchase.",
      sponsorBio: "Handcrafted sustainable natural fibers by local artisans."
    },
    {
      id: "sp-stationery",
      name: "Kagaz Recycled Stationery",
      category: "Books & Paper",
      logo: "fa-book-open",
      accentColor: "#7c3aed",
      rewardTitle: "₹75 Off Recycled Paper Notebooks Set",
      description: "Plantable seed paper notebook & seed pencil combo discount.",
      cost: 90, // 90 reco points
      valueInr: 75,
      terms: "Redeemable online and in participating university book stores.",
      sponsorBio: "Turning waste paper into reusable, plantable green stationery."
    },
    {
      id: "sp-solarpower",
      name: "Surya Urja Clean Tech",
      category: "Renewable Energy",
      logo: "fa-solar-panel",
      accentColor: "#d97706",
      rewardTitle: "₹200 Off Portable Solar Chargers",
      description: "Flat ₹200 discount code on compact solar power banks and LED emergency lights.",
      cost: 200, // 200 reco points
      valueInr: 200,
      terms: "Valid on direct website checkout. Includes free pan-India delivery.",
      sponsorBio: "Empowering clean renewable energy for Indian households."
    }
  ],

  // Sample simulation QR codes strictly conforming to Plastic, Tin, and Paper rules
  sampleQRCodes: [
    {
      label: "1 Plastic Bottle (+5 reco pts)",
      item: "plastic_bottle",
      quantity: 1,
      binId: "BIN-MUMBAI-01",
      points: 5,
      note: "5 reco pts per bottle"
    },
    {
      label: "2 Plastic Bottles (+10 reco pts)",
      item: "plastic_bottle",
      quantity: 2,
      binId: "BIN-CAMPUS-02",
      points: 10,
      note: "5 reco pts per bottle"
    },
    {
      label: "1 Tin Can (+10 reco pts)",
      item: "tin_can",
      quantity: 1,
      binId: "BIN-DELHI-04",
      points: 10,
      note: "10 reco pts per tin"
    },
    {
      label: "Paper Waste (100 gm) (+10 reco pts)",
      item: "paper_waste",
      weightGrams: 100,
      binId: "BIN-BLR-08",
      points: 10,
      note: "10 reco pts per 100 gm"
    },
    {
      label: "Paper Waste (200 gm) (+20 reco pts)",
      item: "paper_waste",
      weightGrams: 200,
      binId: "BIN-CAMPUS-02",
      points: 20,
      note: "10 reco pts per 100 gm"
    },
    {
      label: "Paper Waste (500 gm) (+50 reco pts)",
      item: "paper_waste",
      weightGrams: 500,
      binId: "BIN-MUMBAI-01",
      points: 50,
      note: "10 reco pts per 100 gm"
    }
  ]
};

// Initial disposal history records for immediate showcase (Only Plastic, Tin, Paper)
const INITIAL_HISTORY = [
  {
    id: "disp_101",
    timestamp: new Date(Date.now() - 3600 * 1000 * 2).toISOString(), // 2 hours ago
    binId: "BIN-MUMBAI-01",
    binName: "Metro Gate Green Chute",
    itemName: "Plastic Bottle (PET) [1 unit]",
    category: "Plastic",
    points: 5,
    co2SavedKg: 0.08,
    storageTarget: "localhost"
  },
  {
    id: "disp_102",
    timestamp: new Date(Date.now() - 3600 * 1000 * 18).toISOString(), // Yesterday
    binId: "BIN-DELHI-04",
    binName: "Connaught Place Smart Kiosk",
    itemName: "Tin Waste / Can [1 unit]",
    category: "Tin",
    points: 10,
    co2SavedKg: 0.22,
    storageTarget: "localhost"
  },
  {
    id: "disp_103",
    timestamp: new Date(Date.now() - 3600 * 1000 * 40).toISOString(), // 2 days ago
    binId: "BIN-BLR-08",
    binName: "Tech Park Eco Station",
    itemName: "Paper Waste (200 gm)",
    category: "Paper",
    points: 20,
    co2SavedKg: 0.24,
    storageTarget: "localhost"
  }
];
