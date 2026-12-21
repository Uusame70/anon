
(() => {
"use strict";

/* MAYAR KOZMETIK - ARAPÇA MAĞAZA + WHATSAPP SİPARİŞ */
const SUPABASE_URL = "https://mbzwxfyjqlfxdzadofbf.supabase.co";
const SUPABASE_KEY = "sb_publishable_JmjCfGzzpAraLjHB0AaoHQ_xKfZI6lY";
const B2 = "https://b2-image.usameismail70.workers.dev";
const WHATSAPP_NUMBER = "905074444502";
const CART_KEY = "mayar_cart_v1";
const FAV_KEY = "mayar_favorites_v1";

let items = [];
let cart = load(CART_KEY);
let favorites = load(FAV_KEY);
let activeCategory = "all";
let activeSearch = "";
let db = null;
let perfumeSizes = [];
let perfumeIntensities = [];
let perfumePriceRows = [];

const $ = (s, r = document) => r.querySelector(s);
const money = n => n == null || n === ""
  ? "السعر عند الطلب"
  : Number(n).toLocaleString("ar-TN") + " ₺";

function load(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return Array.isArray(v) ? v : [];
  } catch (_) { return []; }
}

function save() {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
}

function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
}

function imgUrl(value) {
  if (!value) return "";
  let raw = String(value).trim();
  if (!raw) return "";

  if ((raw.startsWith("{") && raw.endsWith("}")) ||
      (raw.startsWith("[") && raw.endsWith("]"))) {
    try {
      const x = JSON.parse(raw);
      raw = typeof x === "string" ? x : (x.url || x.publicUrl || x.path || x.key || "");
    } catch (_) {}
  }

  if (!raw) return "";

  if (raw.startsWith("/api/b2-image") || raw.startsWith("api/b2-image")) {
    try {
      const u = new URL(raw, location.origin);
      const key = u.searchParams.get("key");
      if (key) return B2 + "?key=" + encodeURIComponent(key);
    } catch (_) {}
    return raw.startsWith("/") ? location.origin + raw : raw;
  }

  if (/^https?:\/\//i.test(raw)) {
    try {
      const u = new URL(raw);
      if (u.pathname === "/api/b2-image") {
        const key = u.searchParams.get("key");
        if (key) return B2 + "?key=" + encodeURIComponent(key);
      }
    } catch (_) {}
    return raw;
  }

  if (raw.startsWith("/")) return location.origin + raw;

  if (/^(admin|whatsapp|perfume)\//i.test(raw))
    return B2 + "?key=" + encodeURIComponent(raw);

  return new URL(raw, location.href).href;
}

function getItem(id) {
  return items.find(x => x.id === id);
}

function categoryLabels(value) {
  const dict = {
    "perfume":"العطور","perfumes":"العطور","parfüm":"العطور","parfum":"العطور",
    "عطور":"العطور","العطور":"العطور",
    "cosmetics":"مستحضرات التجميل","cosmetic":"مستحضرات التجميل",
    "kozmetik":"مستحضرات التجميل","مستحضرات التجميل":"مستحضرات التجميل",
    "skincare":"منتجات العناية","skin care":"منتجات العناية",
    "cilt bakımı":"منتجات العناية","bakım ürünleri":"منتجات العناية",
    "bakim urunleri":"منتجات العناية","bakım":"منتجات العناية",
    "care products":"منتجات العناية","منتجات العناية":"منتجات العناية",
    "hair care":"العناية بالشعر","haircare":"العناية بالشعر","saç bakımı":"العناية بالشعر",
    "soap":"الصابون","soaps":"الصابون","sabun":"الصابون","صابون":"الصابون","الصابون":"الصابون",
    "incense":"البخور","bukhoor":"البخور","buhur":"البخور","بخور":"البخور","البخور":"البخور",
    "accessories":"الإكسسوارات","jewellery":"الإكسسوارات","jewelry":"الإكسسوارات",
    "aksesuar":"الإكسسوارات","إكسسوارات":"الإكسسوارات",
    "gifts":"الهدايا","gift":"الهدايا","hediye":"الهدايا","هدايا":"الهدايا"
  };

  const parts = String(value || "").split(/[,،;|]+/).map(x => x.trim()).filter(Boolean);

  return [...new Set((parts.length ? parts : ["أخرى"]).map(x =>
    dict[x.toLocaleLowerCase("tr-TR")] || x
  ))];
}

function toast(message) {
  let el = $("#mayarToast");

  if (!el) {
    el = document.createElement("div");
    el.id = "mayarToast";
    el.style.cssText = "position:fixed;bottom:85px;left:50%;transform:translateX(-50%);background:#4a1729;color:white;padding:12px 18px;border-radius:10px;z-index:10002;direction:rtl;box-shadow:0 4px 20px #0002";
    document.body.append(el);
  }

  el.textContent = message;
  el.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.hidden = true, 2300);
}

function styles() {
  if ($("#mayarStyles")) return;

  const style = document.createElement("style");
  style.id = "mayarStyles";

  style.textContent = `
    html,body{direction:rtl;text-align:right}
    .product-minimal,.notification-toast,.header-top,.desktop-navigation-menu,
    main>.banner,main>.category,.product-container .sidebar{display:none!important}
    .product-container>.container{display:block!important;width:min(100% - 24px,1200px);margin:auto}
    .product-main{width:100%!important;min-width:0}
    .product-main>.title{direction:rtl;text-align:right;margin-bottom:18px}
    .mayar-category-section{margin:18px 0 22px;direction:rtl}
    .mayar-category-section h2{color:#4a1729;font-size:20px;margin:0 0 12px}
    .mayar-categories{display:flex!important;flex-wrap:nowrap!important;overflow-x:auto!important;gap:10px;padding:5px 2px 12px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
    .mayar-categories::-webkit-scrollbar{display:none}
    .mayar-category{flex:0 0 auto!important;min-width:max-content;border:2px solid #d2ae35;border-radius:28px;padding:10px 18px;background:#1d2d49;color:#e8ca51;font:inherit;font-weight:800;white-space:nowrap;cursor:pointer}
    .mayar-category.active,.mayar-category:hover{background:#4a1729;color:#f4d75d;border-color:#d2ae35}
    .mayar-category-icon{display:inline-block;margin-inline-start:6px;font-size:15px}
    .mayar-category small{display:none}
    .mayar-category-name{font-size:13px}
    .product-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px;direction:rtl}
    .product-grid>*{min-width:0}
    .product-grid .showcase{min-width:0;direction:rtl;text-align:right}
    .product-grid .showcase-banner{overflow:hidden;cursor:pointer}
    .product-grid .showcase-banner .product-img.default{display:block!important;opacity:1!important;visibility:visible;width:100%;height:230px;object-fit:contain;background:#fff}
    .product-grid .showcase-banner .product-img.hover{display:none!important;opacity:0!important;visibility:hidden!important}
    .product-grid .showcase-content{padding:12px;direction:rtl;text-align:right}
    .product-grid .showcase-title{overflow-wrap:anywhere;line-height:1.6}
    .mayar-actions{display:flex;gap:7px;flex-wrap:wrap;margin-top:12px;direction:rtl}
    .mayar-actions button{border:0;border-radius:9px;padding:10px 12px;cursor:pointer;font:inherit;font-size:13px;font-weight:700}
    .mayar-add{background:#4a1729;color:#fff;flex:1}
    .mayar-fav{background:#f4e9ec;color:#7d243e}
    .mayar-fav.active{background:#7d243e;color:#fff}
    .mayar-view{background:#f1ece6;color:#4a1729}
    #mayarLayer{display:none;position:fixed;inset:0;background:#171017aa;z-index:10000;padding:15px;overflow:auto;align-items:center;justify-content:center;direction:rtl}
    #mayarLayer.open{display:flex}
    .mayar-box{background:#fff;color:#211b20;border-radius:16px;padding:22px;width:min(760px,100%);max-height:92vh;overflow:auto;position:relative;direction:rtl;text-align:right}
    .mayar-x{float:left;border:0;border-radius:50%;width:35px;height:35px;font-size:22px;cursor:pointer;background:#f5eeee}
    .mayar-detail{display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:center;direction:rtl}
    .mayar-detail img{width:100%;height:300px;object-fit:contain;background:#faf8f6}
    .mayar-detail h2{font-size:24px;line-height:1.5}
    .mayar-price{font-size:22px;font-weight:bold;color:#8a622d;margin:14px 0}
    .mayar-row{display:grid;grid-template-columns:65px 1fr auto;gap:10px;align-items:center;padding:12px 0;border-bottom:1px solid #eee;direction:rtl}
    .mayar-row img{width:65px;height:65px;object-fit:contain}
    .mayar-row button{border:0;border-radius:7px;padding:7px 10px;cursor:pointer;background:#f3eeee;color:#4a1729}
    .mayar-total{text-align:left;font-weight:bold;font-size:20px;margin-top:18px}
    .mayar-empty{text-align:center;padding:25px;color:#817780}
    #mayarOrderBar{position:fixed;z-index:9998;bottom:0;right:0;left:0;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 14px calc(11px + env(safe-area-inset-bottom));direction:rtl;background:#1d2d49;color:#fff;box-shadow:0 -5px 20px #0002}
    #mayarOrderBar .total{font-weight:800;white-space:nowrap}
    #mayarOrderBar .total b{color:#e8ca51;font-size:19px;margin-inline:4px}
    #mayarOrderButton{border:0;border-radius:9px;padding:12px 15px;background:#20a85a;color:#fff;font:inherit;font-weight:800;cursor:pointer;white-space:nowrap}
    #mayarOrderButton:disabled{opacity:.55;cursor:not-allowed}
    body{padding-bottom:76px!important}
    @media(max-width:1000px){.product-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
    @media(max-width:768px){.product-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.product-grid .showcase-banner .product-img.default{height:190px}.product-grid .showcase-content{padding:10px}.product-grid .showcase-title{font-size:13px}}
    @media(max-width:600px){.mayar-detail{grid-template-columns:1fr}.mayar-detail img{height:220px}.mayar-box{padding:16px}.mayar-row{grid-template-columns:55px 1fr}.mayar-row>:last-child{grid-column:2}}
    @media(max-width:420px){.product-grid{gap:9px}.product-grid .showcase-banner .product-img.default{height:145px}.product-grid .showcase-content{padding:8px}#mayarOrderBar{padding-inline:10px}#mayarOrderButton{padding:11px 10px;font-size:13px}#mayarOrderBar .total{font-size:12px}}
  `;

  document.head.append(style);
}

function renderCategories() {
  const grid = $(".product-grid");
  if (!grid) return;

  $("#mayarCategories")?.remove();

  const groups = new Map();

  items.forEach(p => categoryLabels(p.category).forEach(label =>
    groups.set(label, (groups.get(label) || 0) + 1)
  ));

  const icons = {"العطور":"🌸","مستحضرات التجميل":"🧴","منتجات العناية":"✨","العناية بالبشرة":"🫧","العناية بالشعر":"🫧","الصابون":"🧼","البخور":"🌿","الإكسسوارات":"💎","الهدايا":"🎁","أخرى":"🛍️"};

  const section = document.createElement("section");
  section.id = "mayarCategories";
  section.className = "mayar-category-section";

  section.innerHTML = `
    <h2>تسوق حسب الفئة</h2>
    <div class="mayar-categories">
      <button type="button" class="mayar-category active" data-category="all">🛍️ <span class="mayar-category-name">جميع المنتجات</span></button>
      ${[...groups.keys()].map(name => `
        <button type="button" class="mayar-category" data-category="${esc(name)}">
          <span class="mayar-category-icon">${icons[name] || "✨"}</span>
          <span class="mayar-category-name">${esc(name)}</span>
        </button>`).join("")}
    </div>`;

  grid.parentElement.insertBefore(section, grid);

  section.addEventListener("click", e => {
    const b = e.target.closest("[data-category]");
    if (!b) return;

    activeCategory = b.dataset.category;
    section.querySelectorAll(".mayar-category").forEach(x => x.classList.toggle("active", x === b));
    applyFilters();
  });
}

function applyFilters() {
  const grid = $(".product-grid");
  if (!grid) return;

  [...grid.children].forEach((card, index) => {
    const p = items[index];
    if (!p) return;

    const cats = categoryLabels(p.category);
    const catOK = activeCategory === "all" || cats.includes(activeCategory);
    const searchOK = p.name.toLocaleLowerCase("ar").includes(activeSearch);

    card.hidden = !(catOK && searchOK);
  });
}

function layer(html) {
  let el = $("#mayarLayer");

  if (!el) {
    el = document.createElement("div");
    el.id = "mayarLayer";
    el.innerHTML = `<section class="mayar-box"><button class="mayar-x" aria-label="إغلاق">×</button><div id="mayarContent"></div></section>`;
    document.body.append(el);

    el.addEventListener("click", e => {
      if (e.target === el || e.target.closest(".mayar-x")) close();
    });

    document.addEventListener("keydown", e => {
      if (e.key === "Escape") close();
    });
  }

  $("#mayarContent").innerHTML = html;
  el.classList.add("open");
  document.body.style.overflow = "hidden";
}

function close() {
  $("#mayarLayer")?.classList.remove("open");
  document.body.style.overflow = "";
}

function updateCounts() {
  const count = cart.reduce((n, x) => n + x.qty, 0);

  document.querySelectorAll(".header-user-actions .action-btn,.mobile-bottom-navigation .action-btn").forEach(button => {
    const icon = $("ion-icon", button)?.getAttribute("name") || "";

    if (icon.includes("heart")) {
      const c = $(".count", button);
      if (c) c.textContent = favorites.length;
      button.dataset.mayarAction = "favorites";
    }

    if (icon.includes("bag")) {
      const c = $(".count", button);
      if (c) c.textContent = count;
      button.dataset.mayarAction = "cart";
    }
  });

  document.querySelectorAll(".mayar-fav[data-id]").forEach(button => {
    const on = favorites.includes(button.dataset.id);
    button.classList.toggle("active", on);
    button.textContent = on ? "♥ في المفضلة" : "♡ المفضلة";
  });

  updateOrderBar();
}

function priceFor(perfumeId, sizeId, intensityId) {
  const row = perfumePriceRows.find(x =>
    String(x.perfume_id) === String(perfumeId) &&
    String(x.size_id) === String(sizeId) &&
    String(x.intensity_id) === String(intensityId)
  );
  return row ? Number(row.price) : null;
}

function add(id, sizeId = null, intensityId = null) {
  const product = getItem(id);
  if (!product) return;

  if (id.startsWith("p-")) {
    if (!sizeId || !intensityId) { details(id); return; }
    const size = perfumeSizes.find(x => String(x.id) === String(sizeId));
    const intensity = perfumeIntensities.find(x => String(x.id) === String(intensityId));
    const price = priceFor(id.slice(2), sizeId, intensityId);
    if (price == null) { toast("هذا الحجم والتركيز غير متوفرين لهذا العطر حالياً"); return; }
    const key = id + "::" + sizeId + "::" + intensityId;
    const found = cart.find(x => x.key === key);
    if (found) found.qty++;
    else cart.push({id, key, sizeId:String(sizeId), intensityId:String(intensityId),
      sizeLabel:size?.label || "", intensityLabel:intensity?.name || intensity?.label || "",
      price, qty:1});
  } else {
    const found = cart.find(x => x.id === id && !x.key);
    if (found) found.qty++;
    else cart.push({id,qty:1});
  }

  save();
  updateCounts();
  toast("تمت إضافة المنتج إلى السلة");
}

function fav(id) {
  if (favorites.includes(id)) {
    favorites = favorites.filter(x => x !== id);
    toast("تمت إزالة المنتج من المفضلة");
  } else {
    favorites.push(id);
    toast("تمت إضافة المنتج إلى المفضلة");
  }

  save();
  updateCounts();
}

function details(id) {
  const p = getItem(id);
  if (!p) return;

  const isPerfume = id.startsWith("p-");
  const availableSizes = perfumeSizes.filter(x => x.active !== false).sort((a,b) => {
    const a100=String(a.label||"").replace(/\s/g,"").toLowerCase()==="100ml";
    const b100=String(b.label||"").replace(/\s/g,"").toLowerCase()==="100ml";
    return Number(b100)-Number(a100) || (Number(a.sort_order)||0)-(Number(b.sort_order)||0);
  });
  const availableIntensities = perfumeIntensities.filter(x => x.active !== false);
  const firstSize = availableSizes[0];
  const firstIntensity = availableIntensities[0];
  const initialPrice = isPerfume && firstSize && firstIntensity
    ? priceFor(id.slice(2), firstSize.id, firstIntensity.id) : p.price;

  layer(`<div class="mayar-detail">
    <img src="${esc(imgUrl(p.image))}" alt="${esc(p.name)}" onerror="this.style.visibility='hidden'">
    <div><p>${esc(categoryLabels(p.category).join("، "))}</p><h2>${esc(p.name)}</h2>
    ${p.description ? `<p>${esc(p.description)}</p>` : ""}
    ${isPerfume ? `
      <label style="display:block;margin:12px 0 5px;font-weight:700">حجم العبوة</label>
      <select id="mayarSizeSelect" style="width:100%;padding:11px;border:1px solid #ddd;border-radius:8px">
        ${availableSizes.map(x => `<option value="${esc(x.id)}">${esc(x.label)}</option>`).join("")}
      </select>
      <label style="display:block;margin:12px 0 5px;font-weight:700">تركيز العطر</label>
      <select id="mayarIntensitySelect" style="width:100%;padding:11px;border:1px solid #ddd;border-radius:8px">
        ${availableIntensities.map(x => `<option value="${esc(x.id)}">${esc(x.name || x.label)}</option>`).join("")}
      </select>
    ` : ""}
    <div class="mayar-price" id="mayarDetailPrice">${money(initialPrice)}</div>
    <div class="mayar-actions">
      <button class="mayar-add" data-do="add" data-id="${esc(id)}">أضف إلى السلة</button>
      <button class="mayar-fav" data-do="fav" data-id="${esc(id)}">♡ المفضلة</button>
    </div></div></div>`);

  if (isPerfume) {
    const refreshPrice = () => {
      const sizeId = $("#mayarSizeSelect")?.value;
      const intensityId = $("#mayarIntensitySelect")?.value;
      $("#mayarDetailPrice").textContent = money(priceFor(id.slice(2), sizeId, intensityId));
    };
    $("#mayarSizeSelect")?.addEventListener("change", refreshPrice);
    $("#mayarIntensitySelect")?.addEventListener("change", refreshPrice);
  }
}

function showCart() {
  const rows = cart.map(x => ({...x,p:getItem(x.id)})).filter(x => x.p);
  const total = rows.reduce((s,x) => s + (Number(x.price ?? x.p.price)||0)*x.qty,0);

  layer(`<h2>سلة التسوق</h2>
    ${rows.length ? rows.map(x => `<div class="mayar-row">
      <img src="${esc(imgUrl(x.p.image))}" onerror="this.style.visibility='hidden'" alt="">
      <div><b>${esc(x.p.name)}</b><div>${x.sizeLabel ? esc(x.sizeLabel) + " · " + esc(x.intensityLabel) + " · " : ""}${money(x.price ?? x.p.price)}</div>
      <button data-do="minus" data-key="${esc(x.key || x.id)}">−</button> ${x.qty}
      <button data-do="plus" data-key="${esc(x.key || x.id)}">+</button></div>
      <button data-do="remove" data-key="${esc(x.key || x.id)}">حذف</button>
    </div>`).join("") : `<div class="mayar-empty">سلتك فارغة حالياً</div>`}
    <div class="mayar-total">المجموع: ${money(total)}</div>
    <p style="font-size:12px;color:#817780">يتم حفظ السلة على هذا الجهاز.</p>`);
}

function showFav() {
  const rows = favorites.map(getItem).filter(Boolean);

  layer(`<h2>المفضلة</h2>
    ${rows.length ? rows.map(p => `<div class="mayar-row">
      <img src="${esc(imgUrl(p.image))}" onerror="this.style.visibility='hidden'" alt="">
      <div><b>${esc(p.name)}</b><div>${money(p.price)}</div>
      <button data-do="details" data-id="${esc(p.id)}">التفاصيل</button></div>
      <button data-do="fav" data-id="${esc(p.id)}">حذف</button>
    </div>`).join("") : `<div class="mayar-empty">لا توجد منتجات في المفضلة بعد</div>`}`);
}

function makeCard(p, index) {
  const card = document.createElement("div");
  card.className = "showcase";

  const banner = document.createElement("div");
  banner.className = "showcase-banner";
  banner.style.cursor = "pointer";

  const image = document.createElement("img");
  image.className = "product-img default";
  image.alt = p.name;
  image.loading = index < 4 ? "eager" : "lazy";
  image.decoding = "async";

  const src = imgUrl(p.image);

  if (src) image.src = src;
  else image.style.visibility = "hidden";

  image.onerror = () => {
    image.onerror = null;
    image.style.visibility = "hidden";
  };

  banner.append(image);
  banner.onclick = () => details(p.id);

  const content = document.createElement("div");
  content.className = "showcase-content";

  const category = document.createElement("div");
  category.className = "showcase-category";
  category.textContent = categoryLabels(p.category).join("، ");

  const link = document.createElement("a");
  link.href = "#";
  link.onclick = e => {
    e.preventDefault();
    details(p.id);
  };

  const title = document.createElement("h3");
  title.className = "showcase-title";
  title.textContent = p.name;
  link.append(title);

  const priceBox = document.createElement("div");
  priceBox.className = "price-box";

  const price = document.createElement("p");
  price.className = "price";
  price.textContent = money(p.price);
  priceBox.append(price);

  const actions = document.createElement("div");
  actions.className = "mayar-actions";

  actions.innerHTML = `
    <button class="mayar-add" data-do="add" data-id="${esc(p.id)}">أضف إلى السلة</button>
    <button class="mayar-fav" data-do="fav" data-id="${esc(p.id)}">♡ المفضلة</button>
    <button class="mayar-view" data-do="details" data-id="${esc(p.id)}">التفاصيل</button>`;

  content.append(category,link,priceBox,actions);
  card.append(banner,content);

  return card;
}

/* ÖNE ÇIKAN ÜRÜN */
async function renderFeaturedProduct() {
  const section = $("#mayarFeatured");

  if (!section || !db) return;

  section.hidden = true;

  try {
    const { data, error } = await db
      .from("store_settings")
      .select("value")
      .eq("key", "featured_product")
      .maybeSingle();

    if (error) throw error;

    const setting = data?.value;

    if (
      !setting ||
      !setting.id ||
      !["cosmetics", "perfumes"].includes(setting.type)
    ) {
      return;
    }

    const productId =
      (setting.type === "cosmetics" ? "c-" : "p-") +
      String(setting.id);

    const product = getItem(productId);

    if (!product) return;

    const imageUrl = imgUrl(product.image);

    if (!imageUrl) return;

    const image = $("#mayarFeaturedImage");
    const name = $("#mayarFeaturedName");
    const description = $("#mayarFeaturedDesc");
    const price = $("#mayarFeaturedPrice");
    const addButton = $("#mayarFeaturedAdd");

    if (!image || !name || !description || !price || !addButton) return;

    image.onerror = () => {
      section.hidden = true;
    };

    image.src = imageUrl;
    image.alt = product.name;

    name.textContent = product.name;

    description.textContent =
      product.description ||
      "منتج مختار بعناية من MAYAR KOZMETIK";

    price.textContent = money(product.price);

    addButton.onclick = () => add(product.id);

    section.hidden = false;

  } catch (error) {
    console.error("Featured product loading error:", error);
    section.hidden = true;
  }
}

function cartTotal() {
  return cart.reduce((sum,row) => {
    const p = getItem(row.id);
    return sum + (p ? (Number(row.price ?? p.price)||0)*row.qty : 0);
  },0);
}

function updateOrderBar() {
  const total = $("#mayarBarTotal");
  const button = $("#mayarOrderButton");

  if (total) total.textContent = money(cartTotal());
  if (button) button.disabled = cart.length === 0;
}

function createOrderBar() {
  if ($("#mayarOrderBar")) return;

  const bar = document.createElement("div");
  bar.id = "mayarOrderBar";

  bar.innerHTML = `<div class="total">المجموع: <b id="mayarBarTotal">0 ₺</b></div>
    <button id="mayarOrderButton" type="button">إرسال الطلب عبر واتساب</button>`;

  document.body.append(bar);
  $("#mayarOrderButton").addEventListener("click", sendWhatsAppOrder);

  updateOrderBar();
}

async function sendWhatsAppOrder() {
  const rows = cart.map(x => ({...x,p:getItem(x.id)})).filter(x => x.p);

  if (!rows.length) {
    toast("السلة فارغة");
    return;
  }

  if (!db) {
    toast("قاعدة البيانات غير متصلة");
    return;
  }

  const wa = window.open("about:blank","_blank");
  const button = $("#mayarOrderButton");

  button.disabled = true;
  button.textContent = "جارٍ تجهيز الطلب...";

  try {
    const total = cartTotal();

    const orderItems = rows.map(x => ({
      product_id:x.id,
      name:x.p.name,
      quantity:x.qty,
      size:x.sizeLabel || null,
      intensity:x.intensityLabel || null,
      unit_price:Number(x.price ?? x.p.price)||0,
      line_total:(Number(x.price ?? x.p.price)||0)*x.qty
    }));

    const {data,error} = await db.rpc("create_store_order",{
      p_items:orderItems,p_total:total
    });

    if (error) throw error;

    const number = Number(data);

    if (!Number.isInteger(number) || number < 11111)
      throw new Error("Sipariş numarası alınamadı.");

    const message = [
      "رقم الطلب: " + number,
      "",
      "طلب جديد:",
      "",
      ...rows.flatMap(x => [
        "• " + x.p.name,
        "  " + (x.sizeLabel ? x.sizeLabel + " / " + x.intensityLabel + " · " : "") +
          money(x.price ?? x.p.price) + " × " + x.qty + " = " +
          money((Number(x.price ?? x.p.price)||0)*x.qty),
        ""
      ]),
      "الإجمالي: " + money(total)
    ].join("\n");

    const url = "https://wa.me/" + WHATSAPP_NUMBER +
      "?text=" + encodeURIComponent(message);

    if (wa) wa.location.href = url;
    else location.href = url;

    cart = [];
    save();
    updateCounts();
    toast("تم تسجيل الطلب رقم " + number);

  } catch (err) {
    if (wa) wa.close();

    console.error("MAYAR order error:",err);
    toast("تعذر تسجيل الطلب: " + (err.message || err));

  } finally {
    button.disabled = cart.length === 0;
    button.textContent = "إرسال الطلب عبر واتساب";
    updateOrderBar();
  }
}

function bind() {
  document.addEventListener("click",event => {
    const button = event.target.closest("[data-do]");

    if (button) {
      event.preventDefault();

      const id = button.dataset.id;
      const action = button.dataset.do;

      if (action === "add") {
        if (id.startsWith("p-")) {
          const sizeId=$("#mayarSizeSelect")?.value;
          const intensityId=$("#mayarIntensitySelect")?.value;
          if (priceFor(id.slice(2),sizeId,intensityId) != null) {
            add(id,sizeId,intensityId);
            close();
          } else toast("هذا الحجم والتركيز غير متوفرين لهذا العطر حالياً");
        } else add(id);
      }

      if (action === "fav") {
        fav(id);

        if ($("#mayarLayer")?.classList.contains("open") &&
            $("#mayarContent h2")?.textContent === "المفضلة") showFav();
      }

      if (action === "details") details(id);

      if (action === "plus" || action === "minus") {
        const key = button.dataset.key || id;
        const row = cart.find(x => (x.key || x.id) === key);

        if (row) {
          row.qty += action === "plus" ? 1 : -1;

          if (row.qty <= 0)
            cart = cart.filter(x => (x.key || x.id) !== key);

          save();
          updateCounts();
          showCart();
        }
      }

      if (action === "remove") {
        const key = button.dataset.key || id;
        cart = cart.filter(x => (x.key || x.id) !== key);
        save();
        updateCounts();
        showCart();
      }

      return;
    }

    const header = event.target.closest("[data-mayar-action]");

    if (header) {
      if (header.dataset.mayarAction === "cart") showCart();
      if (header.dataset.mayarAction === "favorites") showFav();
    }
  });
}

async function start() {
  styles();
  bind();
  createOrderBar();

  document.documentElement.lang = "ar";
  document.documentElement.dir = "rtl";
  document.body.dir = "rtl";

  const search = $(".search-field");

  if (search) {
    search.placeholder = "ابحث عن منتج...";

    search.addEventListener("input",() => {
      activeSearch = search.value.trim().toLocaleLowerCase("ar");
      applyFilters();
    });
  }

  const grid = $(".product-grid");

  if (!grid) {
    console.error("لم يتم العثور على product-grid");
    return;
  }

  if (!window.supabase?.createClient) {
    console.error("Supabase library is not loaded");
    return;
  }

  const title = grid.parentElement?.querySelector(":scope > .title");

  if (title)
    title.textContent = "منتجات MAYAR KOZMETIK";

  grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;padding:30px">جارٍ تحميل المنتجات...</p>`;

  db = window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);

  try {
    const queryWithTimeout = (query, label) => Promise.race([
      query,
      new Promise(resolve => setTimeout(
        () => resolve({data:null,error:new Error(label+" query timed out")}),
        12000
      ))
    ]);

    const [c,p,z,i,pr] = await Promise.all([
      queryWithTimeout(db.from("whatsapp_products").select("*"), "Products"),
      queryWithTimeout(db.from("perfumes").select("*"), "Perfumes"),
      queryWithTimeout(db.from("perfume_sizes").select("id,label,active,sort_order").eq("active",true).order("sort_order"), "Perfume sizes"),
      queryWithTimeout(db.from("perfume_intensities").select("*").eq("active",true).order("sort_order"), "Perfume intensities"),
      queryWithTimeout(db.from("perfume_prices").select("*"), "Perfume prices")
    ]);

    // Product catalogs must remain available even if optional perfume pricing
    // tables are temporarily missing or blocked by database permissions.
    if (c.error) throw c.error;
    if (p.error) throw p.error;

    if (z.error) console.warn("Perfume sizes unavailable; using product fallback:", z.error);
    if (i.error) console.warn("Perfume intensities unavailable; using product fallback:", i.error);
    if (pr.error) console.warn("Perfume prices unavailable; showing request prices:", pr.error);

    const cosmetics = (c.data||[])
      .filter(x=>x.active!==false)
      .map(x=>({
        id:"c-"+x.id,
        name:x.name_ar||x.name||"منتج",
        image:x.img,
        category:x.category||"مستحضرات التجميل",
        price:x.price==null?null:Number(x.price),
        description:x.description_ar||x.description||""
      }));

    perfumeSizes=z.error?[]:(z.data||[]);
    perfumeIntensities=i.error?[]:(i.data||[]);
    perfumePriceRows=pr.error?[]:(pr.data||[]);
    const defaultSize=perfumeSizes.find(x => String(x.label).replace(/\s/g,"").toLowerCase()==="100ml") || perfumeSizes[0];
    const defaultIntensity=perfumeIntensities[0];

    const perfumes=(p.data||[])
      .filter(x=>x.active!==false)
      .map(x=>{
        const row=defaultSize&&defaultIntensity&&priceFor(x.id,defaultSize.id,defaultIntensity.id);

        return {
          id:"p-"+x.id,
          name:x.name_ar||x.name||"عطر",
          image:x.image_url||x.img,
          category:"العطور",
          price:row == null ? null : Number(row),
          description:x.description_ar||x.description||""
        };
      });

    items=[...cosmetics,...perfumes];

    await renderFeaturedProduct();

    grid.innerHTML="";

    if (!items.length) {
      grid.innerHTML=`<p style="grid-column:1/-1;text-align:center;padding:30px">لا توجد منتجات حالياً</p>`;
      updateCounts();
      return;
    }

    renderCategories();

    items.forEach((p,index)=>grid.append(makeCard(p,index)));

    applyFilters();
    updateCounts();

    console.log("MAYAR KOZMETIK:",items.length,"products loaded");

  } catch(error) {
    console.error("MAYAR product loading error:",error);

    grid.innerHTML=`<p style="grid-column:1/-1;text-align:center;padding:30px">تعذر تحميل المنتجات حالياً. يرجى المحاولة لاحقاً.</p>`;
  }
}

if (document.readyState==="loading") {
  document.addEventListener("DOMContentLoaded",start);
} else {
  start();
}
})();
