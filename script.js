/* ===== Data (menus, hours, coords) ===== */
const messes = [
  {
    name: "Green Leaf Veg Mess",
    type: "Veg",
    price: 70,
    rating: 4.3,
    area: "MG Road",
    phone: "9876543210",
    address: "MG Road, Pune",
    lat: 18.5204,
    lng: 73.8567,
    menusByDay: {
      Mon: ["Paneer Butter Masala", "Roti", "Rice", "Dal"],
      Tue: ["Chole", "Bhature", "Salad"],
      Wed: ["Veg Biryani", "Raita"],
      Thu: ["Mix Veg Curry", "Jeera Rice", "Chapati"],
      Fri: ["Rajma", "Rice", "Papad"],
      Sat: ["Kadhi", "Rice", "Aloo Sabzi"],
      Sun: ["Special Thali"]
    },
    hours: {
      Mon: [{ open: "09:00", close: "15:00" }, { open: "19:00", close: "22:00" }],
      Tue: [{ open: "09:00", close: "15:00" }, { open: "19:00", close: "22:00" }],
      Wed: [{ open: "09:00", close: "15:00" }, { open: "19:00", close: "22:00" }],
      Thu: [{ open: "09:00", close: "15:00" }, { open: "19:00", close: "22:00" }],
      Fri: [{ open: "09:00", close: "15:00" }, { open: "19:00", close: "22:00" }],
      Sat: [{ open: "09:00", close: "15:00" }],
      Sun: []
    }
  },
  {
    name: "Spicy Non-Veg Mess",
    type: "Non-Veg",
    price: 120,
    rating: 4.6,
    area: "FC Road",
    phone: "9123456780",
    address: "FC Road, Pune",
    lat: 18.5293,
    lng: 73.845,
    menusByDay: {
      Mon: ["Chicken Curry", "Roti", "Rice"],
      Tue: ["Egg Curry", "Chapati", "Rice"],
      Wed: ["Fish Fry", "Rice", "Dal"],
      Thu: ["Mutton Curry", "Rice"],
      Fri: ["Chicken Biryani", "Salad"],
      Sat: ["Keema Pav"],
      Sun: ["Special Non-Veg Thali"]
    },
    hours: {
      Mon: [{ open: "10:00", close: "15:00" }, { open: "19:00", close: "23:00" }],
      Tue: [{ open: "10:00", close: "15:00" }, { open: "19:00", close: "23:00" }],
      Wed: [{ open: "10:00", close: "15:00" }, { open: "19:00", close: "23:00" }],
      Thu: [{ open: "10:00", close: "15:00" }, { open: "19:00", close: "23:00" }],
      Fri: [{ open: "10:00", close: "15:00" }, { open: "19:00", close: "23:00" }],
      Sat: [{ open: "10:00", close: "15:00" }],
      Sun: []
    }
  }
];

/* ===== Elements ===== */
const listEl = document.getElementById("list");
const mapFrame = document.getElementById("mapFrame");
const openInMapsBtn = document.getElementById("openInMaps");
const directionsWalk = document.getElementById("directionsWalk");
const directionsDrive = document.getElementById("directionsDrive");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const themeToggle = document.getElementById("themeToggle");
const messCount = document.getElementById("messCount");
const scrollTopBtn = document.getElementById("scrollTop");
const ratingMin = document.getElementById("ratingMin");
const showFavs = document.getElementById("showFavs");

/* ===== Helpers ===== */
const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const now = () => new Date();
function todayKey(d = now()) { return dayNames[d.getDay()]; }
function fmtDistance(km) {
  if (km == null) return "";
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}
function kmBetween(a, b) {
  const R = 6371, d2r = x => x * Math.PI / 180;
  const dLat = d2r(b.lat - a.lat), dLng = d2r(b.lng - a.lng);
  const lat1 = d2r(a.lat), lat2 = d2r(b.lat);
  const x = Math.sin(dLat/2)**2 + Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLng/2)**2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
function isOpenNow(hours) {
  if (!hours) return false;
  const d = todayKey();
  const slots = hours[d];
  if (!slots || !slots.length) return false;
  const t = now();
  const cur = t.getHours() * 60 + t.getMinutes();
  return slots.some(({open, close}) => {
    const [oh, om] = open.split(":").map(Number);
    const [ch, cm] = close.split(":").map(Number);
    const o = oh * 60 + om, c = ch * 60 + cm;
    return cur >= o && cur <= c;
  });
}
function hoursTodayStr(hours) {
  const d = todayKey();
  const slots = hours?.[d] || [];
  if (!slots.length) return "Closed today";
  return slots.map(s => `${s.open}–${s.close}`).join(", ");
}

/* Favorites store */
const favKey = name => `fav:${name}`;
function isFav(name){ return localStorage.getItem(favKey(name)) === "1"; }
function toggleFav(name){
  const k = favKey(name);
  if (isFav(name)) localStorage.removeItem(k);
  else localStorage.setItem(k, "1");
}

/* Active map selection */
let activeMess = null;
function setActiveMess(m) {
  activeMess = m;
  setMapToAddress(m.address);
  [openInMapsBtn, directionsWalk, directionsDrive].forEach(b => b.disabled = false);
  directionsWalk.onclick = () => openDirections(m, "walking");
  directionsDrive.onclick = () => openDirections(m, "driving");
  openInMapsBtn.onclick = () => {
    window.open(`https://www.google.com/maps?q=${encodeURIComponent(m.address)}`, "_blank", "noopener");
  };
}

/* Render cards */
function badgeType(type) {
  return `<span class="badge" style="border-color:${type.startsWith('Veg')?'var(--accent)':'rgba(255,255,255,.3)'}">${type}</span>`;
}
function getTodaysMenu(m) {
  return m.menusByDay?.[todayKey()] || m.menu || [];
}
function render(items) {
  listEl.innerHTML = "";
  items.forEach((m, i) => {
    const section = document.createElement("section");
    section.className = "card";
    section.dataset.index = String(i);
    const openNow = isOpenNow(m.hours);
    const openBadge = `<span class="badge ${openNow ? "green" : "red"}">${openNow ? "Open now" : "Closed"}</span>`;
    section.innerHTML = `
      <h3>${m.name} ${badgeType(m.type)}</h3>
      <div class="meta">
        ⭐ <span class="stars">${m.rating.toFixed(1)}</span>
        <span class="dist">${m._distKm != null ? fmtDistance(m._distKm) : ""}</span>
        <span>${m.area}</span>
        ${openBadge}
      </div>
      <p class="menu"><strong>Today:</strong> ${getTodaysMenu(m).join(", ")}</p>
      <div class="badges">
        <span class="badge accent price">₹${m.price}/meal</span>
        <span class="badge">☎ ${m.phone}</span>
        <span class="badge fav">${isFav(m.name) ? "★ Saved" : "☆ Save"}</span>
      </div>
      <div class="actions">
        <button class="btn" data-map="${m.address}">📍 View on Map</button>
        <button class="btn-outline" data-open="${m.address}">Open in Google Maps ↗</button>
        <button class="btn-outline" data-walk="${i}">Walking</button>
        <button class="btn-outline" data-drive="${i}">Driving</button>
        <button class="btn-outline" data-details="${i}">Details</button>
      </div>
    `;
    listEl.appendChild(section);
  });
  messCount.textContent = `${items.length}`;
}

/* Map helpers */
function setMapToAddress(address) {
  const url = `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`;
  mapFrame.src = url;
}
function openDirections(m, mode = "walking") {
  const dest = m.lat && m.lng ? `${m.lat},${m.lng}` : encodeURIComponent(m.address);
  const url = `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=${mode}`;
  window.open(url, "_blank", "noopener");
}

/* Modal */
const modal = document.getElementById("detailsModal");
const mName = document.getElementById("mName");
const mType = document.getElementById("mType");
const mPrice = document.getElementById("mPrice");
const mRating = document.getElementById("mRating");
const mDistancePill = document.getElementById("mDistance");
const mOpen = document.getElementById("mOpen");
const mArea = document.getElementById("mArea");
const mPhone = document.getElementById("mPhone");
const mMenu = document.getElementById("mMenu");
const mHours = document.getElementById("mHours");
const modalMapBtn = document.getElementById("modalMapBtn");
const modalWalkBtn = document.getElementById("modalWalkBtn");
const modalDriveBtn = document.getElementById("modalDriveBtn");

function openDetails(m) {
  mName.textContent = m.name;
  mType.textContent = m.type;
  mPrice.textContent = `₹${m.price}/meal`;
  mRating.textContent = `⭐ ${m.rating.toFixed(1)}`;
  mDistancePill.textContent = m._distKm != null ? fmtDistance(m._distKm) : "";
  mArea.textContent = m.area;
  mPhone.textContent = m.phone;
  mOpen.textContent = isOpenNow(m.hours) ? "Open now" : "Closed";
  mHours.textContent = hoursTodayStr(m.hours);
  mMenu.innerHTML = "";
  getTodaysMenu(m).forEach(item => {
    const li = document.createElement("li");
    li.textContent = item;
    mMenu.appendChild(li);
  });
  modalMapBtn.onclick = e => { e.preventDefault(); setActiveMess(m); modal.close(); };
  modalWalkBtn.onclick = e => { e.preventDefault(); openDirections(m, "walking"); };
  modalDriveBtn.onclick = e => { e.preventDefault(); openDirections(m, "driving"); };
  modal.showModal();
}

/* Events */
document.addEventListener("click", (e) => {
  const card = e.target.closest(".card");
  if (card) {
    const m = currentList[Number(card.dataset.index)];
    document.querySelectorAll(".card.active").forEach(el => el.classList.remove("active"));
    card.classList.add("active");
    setActiveMess(m);
  }
  const openAddr = e.target.getAttribute("data-open");
  const detailsIdx = e.target.getAttribute("data-details");
  const walkIdx = e.target.getAttribute("data-walk");
  const driveIdx = e.target.getAttribute("data-drive");
  if (openAddr) window.open(`https://www.google.com/maps?q=${encodeURIComponent(openAddr)}`, "_blank", "noopener");
  if (detailsIdx) openDetails(currentList[Number(detailsIdx)]);
  if (walkIdx) openDirections(currentList[Number(walkIdx)], "walking");
  if (driveIdx) openDirections(currentList[Number(driveIdx)], "driving");
});

/* Chip toggles click-anywhere */
document.querySelectorAll("label.chip").forEach(label => {
  label.addEventListener("click", (e) => {
    const cb = label.querySelector("input[type='checkbox']");
    cb.checked = !cb.checked;
    applyFiltersAndSort();
    e.preventDefault();
  });
});

/* Filters */
function readTypeFilters() {
  return Array.from(document.querySelectorAll('input[name="ftype"]:checked')).map(x => x.value);
}
function itemMatchesFilters(m, q, types, rmin, onlyFavs) {
  const text = (m.name + " " + m.area + " " + getTodaysMenu(m).join(", ")).toLowerCase();
  const passText = !q || text.includes(q);
  const passType = types.includes(m.type);
  const passRating = m.rating >= rmin;
  const passFav = !onlyFavs || isFav(m.name);
  return passText && passType && passRating && passFav;
}
function applyFiltersAndSort() {
  const q = searchInput.value.trim().toLowerCase();
  const types = readTypeFilters();
  const rmin = Number(ratingMin.value);
  const onlyFavs = showFavs.checked;
  filtered = messes.filter(m => itemMatchesFilters(m, q, types, rmin, onlyFavs));
  applySort();
}

/* Sort */
sortSelect.addEventListener("change", applySort);
function applySort() {
  const v = sortSelect.value;
  let arr = [...filtered];
  if (v === "priceAsc") arr.sort((a,b)=> a.price - b.price);
  if (v === "priceDesc") arr.sort((a,b)=> b.price - a.price);
  if (v === "ratingDesc") arr.sort((a,b)=> b.rating - a.rating);
  if (v === "nameAsc") arr.sort((a,b)=> a.name.localeCompare(b.name));
  if (v === "distAsc") arr.sort((a,b)=> (a._distKm ?? Infinity) - (b._distKm ?? Infinity));
  currentList = arr;
  render(arr);
}

/* Inputs */
searchInput.addEventListener("input", applyFiltersAndSort);
ratingMin.addEventListener("change", applyFiltersAndSort);
showFavs.addEventListener("change", applyFiltersAndSort);

/* Theme */
themeToggle.addEventListener("click", () => {
  document.documentElement.classList.toggle("light");
});

/* Scroll-to-top */
window.addEventListener("scroll", () => {
  scrollTopBtn.style.display = window.scrollY > 200 ? "block" : "none";
});
scrollTopBtn.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

/* Init */
let currentList = [], filtered = [];
applyFiltersAndSort();
