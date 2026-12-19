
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
let minPriceFilter = "";
let maxPriceFilter = "";
let sortMode = "default";
let perfumeIntensities = [];
let perfumeSizes = [];
let freeShippingThreshold = null;
let perfumePrices = [];
let perfumeGroups = [];
let db = null;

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

const RECENT_PRODUCTS_KEY = "mayar_recent_products_v1";

function readRecentProductIds() {
  try {
    const value = JSON.parse(localStorage.getItem(RECENT_PRODUCTS_KEY) || "[]");
    return Array.isArray(value) ? value.map(String).slice(0,8) : [];
  } catch (_) {
    return [];
  }
}

function rememberRecentProduct(id) {
  const key = String(id);
  const ids = [key, ...readRecentProductIds().filter(x => x !== key)].slice(0,8);
  try { localStorage.setItem(RECENT_PRODUCTS_KEY, JSON.stringify(ids)); } catch (_) {}
  renderRecentProducts();
}

function renderRecentProducts() {
  const grid = $(".product-grid");
  if (!grid || !items.length) return;
  let section = $("#mayarRecentProducts");
  if (!section) {
    section = document.createElement("section");
    section.id = "mayarRecentProducts";
    section.className = "mayar-recent-section";
    const anchor = $("#mayarCategories") || grid;
    anchor.parentElement.insertBefore(section, anchor);
  }
  const recent = readRecentProductIds().map(getItem).filter(Boolean);
  section.hidden = recent.length === 0;
  if (!recent.length) {
    section.innerHTML = "";
    return;
  }
  section.innerHTML = '<h2>آخر المنتجات التي شاهدتها</h2><div class="mayar-recent-list">' +
    recent.map(p => '<button type="button" class="mayar-recent-card" data-do="details" data-id="' + esc(p.id) + '">' +
      '<img src="' + esc(imgUrl(p.image)) + '" alt="' + esc(p.name) + '" loading="lazy" onerror="this.style.visibility=\'hidden\'">' +
      '<b>' + esc(p.name) + '</b><span>' + money(p.price) + '</span></button>').join("") +
    '</div>';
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
    .mayar-filter-empty{margin:18px 0;padding:22px;text-align:center;color:#806b72;background:#fbf7f8;border:1px dashed #d9c7cc;border-radius:12px;direction:rtl}
    .mayar-filter-empty[hidden]{display:none!important}
    .mayar-recent-section{margin:18px 0 22px;direction:rtl}
    .mayar-recent-section[hidden]{display:none!important}
    .mayar-recent-section h2{color:#4a1729;font-size:19px;margin:0 0 11px}
    .mayar-recent-list{display:flex;gap:10px;overflow-x:auto;padding:3px 2px 10px;scrollbar-width:thin}
    .mayar-recent-card{flex:0 0 145px;min-width:145px;background:#fff;border:1px solid #eee4df;border-radius:12px;padding:9px;cursor:pointer;transition:transform .18s,border-color .18s}
    .mayar-recent-card:hover{transform:translateY(-2px);border-color:#c49a53}
    .mayar-recent-card img{width:100%;height:105px;object-fit:contain;background:#faf7f4;border-radius:8px}
    .mayar-recent-card b{display:block;color:#4a1729;font-size:12px;line-height:1.5;margin-top:7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .mayar-recent-card span{display:block;color:#8a6a42;font-size:12px;margin-top:3px}
    .mayar-category-section{margin:18px 0 22px;direction:rtl}
    .mayar-category-section h2{color:#4a1729;font-size:20px;margin:0 0 12px}
    .mayar-categories{display:flex!important;flex-wrap:nowrap!important;overflow-x:auto!important;gap:10px;padding:5px 2px 12px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
    .mayar-categories::-webkit-scrollbar{display:none}
    .mayar-category{flex:0 0 auto!important;min-width:max-content;border:2px solid #d2ae35;border-radius:28px;padding:10px 18px;background:linear-gradient(135deg,#5a1d35 0%,#401326 100%);color:#f4dca2;font:inherit;font-weight:800;white-space:nowrap;cursor:pointer}
    .mayar-category.active,.mayar-category:hover{background:#ead9bd;color:#4a1729;border-color:#b58b42}
    .mayar-category-icon{display:inline-block;margin-inline-start:6px;font-size:15px}
    .mayar-category small{display:none}
    .mayar-category-name{font-size:13px}
    .mayar-filter-toolbar{margin:0 0 10px;padding:8px 10px;background:#fffaf5;border:1px solid #eadbc5;border-radius:10px;direction:rtl}
    .mayar-filter-heading{font-size:12px;font-weight:800;color:#4a1729;margin-bottom:5px}
    .mayar-filter-fields{display:grid;grid-template-columns:minmax(130px,1.5fr) repeat(2,minmax(80px,1fr)) auto;gap:6px;align-items:end}
    .mayar-filter-fields label{display:flex;flex-direction:column;gap:2px;min-width:0;color:#755b60;font-size:10px;font-weight:700}
    .mayar-filter-fields input,.mayar-filter-fields select{width:100%;min-width:0;height:32px;padding:4px 7px;border:1px solid #ddcbb0;border-radius:7px;background:#fff;color:#4a1729;font:inherit;font-size:11px}
    #mayarClearFilters{height:32px;padding:4px 9px;border:1px solid #b58b42;border-radius:7px;background:#f4eadb;color:#4a1729;font:inherit;font-size:10px;font-weight:800;white-space:nowrap;cursor:pointer}
    .mayar-search-group-title{grid-column:1/-1;padding:9px 11px;margin-top:5px;border-right:3px solid #b58b42;background:#fff8ed;color:#4a1729;border-radius:7px;font-size:13px;font-weight:800;direction:rtl;text-align:right}
    .product-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px;direction:rtl}
    .product-grid>*{min-width:0}
    .product-grid .showcase{min-width:0;direction:rtl;text-align:right}
    .product-grid .showcase-banner{overflow:hidden;cursor:pointer;position:relative}
    .product-grid .showcase-banner .product-img.hover{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0;transition:opacity .25s ease;background:#fff}
    .product-grid .showcase-banner:hover .product-img.hover{opacity:1}
    .product-grid .showcase-banner .product-img.default{display:block!important;opacity:1!important;visibility:visible;width:100%;height:230px;object-fit:contain;background:#fff}
    .product-grid .showcase-banner .product-img.hover{display:none!important;opacity:0!important;visibility:hidden!important}
    .product-grid .showcase-content{padding:12px;direction:rtl;text-align:right}
    /* Kartlarda kategori yazısını gizle; ürün adını altın renkle öne çıkar */
    .product-grid .showcase-category{display:none!important}
    .product-grid .showcase-title{overflow-wrap:anywhere;line-height:1.6;color:#b58b42!important;font-weight:800!important}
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
    .mayar-price{font-size:22px;font-weight:bold;color:#8a622d;margin:14px 0}\n    .mayar-option-label{display:block;font-weight:800;color:#4a1729;margin:12px 0 6px}\n    .mayar-option{display:block;width:100%;padding:12px;border:1px solid #dfd2d7;border-radius:9px;background:#fff;color:#282126;font:inherit;direction:rtl}\n    .mayar-add:disabled{opacity:.45;cursor:not-allowed}
    .mayar-copy-link{border:1px solid #d9bd83;border-radius:9px;padding:10px 12px;background:#fffaf3;color:#4a1729;font:inherit;font-weight:700;cursor:pointer}
    .mayar-copy-link:hover{background:#f2e6d3}
    .mayar-row{display:grid;grid-template-columns:65px minmax(0,1fr) auto;gap:10px;align-items:center;padding:12px 0;border-bottom:1px solid #eee;direction:rtl}
    .mayar-row img{width:65px;height:65px;object-fit:contain}
    .mayar-row-meta{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:8px}
    .mayar-row-price{font-weight:700;color:#4a1729;white-space:nowrap}
    .mayar-qty-controls{display:flex;flex-direction:row;align-items:center;justify-content:center;gap:9px;direction:ltr;white-space:nowrap}
    .mayar-row .mayar-qty-controls button{width:34px;height:34px;padding:0;border:1px solid #d9bd83;border-radius:9px;background:#fffaf3;color:#4a1729;font-size:20px;line-height:1}
    .mayar-qty-value{min-width:20px;text-align:center;font-weight:800}
    .mayar-row>button[data-do="remove"]{border:0;border-radius:7px;padding:8px 10px;cursor:pointer;background:#f3eeee;color:#4a1729}
    .mayar-total{text-align:left;font-weight:bold;font-size:20px;margin-top:18px}
    .mayar-empty{text-align:center;padding:25px;color:#817780}
    #mayarOrderBar{position:fixed;z-index:9998;bottom:12px;right:50%;transform:translateX(50%);width:min(calc(100% - 32px),560px);display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 12px;direction:rtl;background:rgba(255,252,247,.97);color:#4a1729;border:1px solid rgba(181,139,66,.55);border-radius:13px;box-shadow:0 3px 12px rgba(74,23,41,.09)}
    #mayarShippingProgress{grid-column:1/-1;width:100%;font-size:11px;color:#755b60;line-height:1.4}
    #mayarShippingProgress[hidden]{display:none!important}
    #mayarShippingProgress .track{height:5px;margin-top:5px;border-radius:99px;background:#eadfdc;overflow:hidden}
    #mayarShippingProgress .fill{height:100%;width:0;background:linear-gradient(90deg,#b58b42,#d8b96f);border-radius:99px;transition:width .25s}
    #mayarOrderBar{flex-wrap:wrap}
    #mayarOrderBar .total{font-size:14px;font-weight:700;white-space:nowrap;color:#4a1729}
    #mayarOrderBar .total b{color:#98733a;font-size:16px;margin-inline:3px}
    #mayarOrderButton{border:0;border-radius:8px;padding:9px 13px;background:#5a1d35;color:#fff;font:inherit;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap;box-shadow:none}
    #mayarOrderButton:disabled{opacity:.55;cursor:not-allowed}
    body{padding-bottom:100px!important}
    @media(max-width:768px){
      .mobile-bottom-navigation{display:none!important}
      #mayarOrderBar{bottom:12px!important;width:calc(100% - 20px)!important;gap:7px!important;padding:8px 9px!important;border-radius:13px!important;flex-wrap:nowrap!important}
      #mayarOrderBar .total{font-size:11px!important}
      #mayarOrderBar .total b{font-size:14px!important}
      #mayarOrderButton{padding:9px 10px!important;font-size:11px!important}
      .mayar-bar-action{width:37px;height:37px;flex:0 0 37px}
      body{padding-bottom:100px!important}
      .product-grid{padding-bottom:75px!important}
      #mayarFeatured{padding-bottom:70px!important}
    }
    .mayar-bar-action{position:relative;display:grid;place-items:center;border:1px solid #e5d4b5;border-radius:10px;background:#fff8ee;color:#4a1729;font-size:19px;cursor:pointer}
    .mayar-bar-action .count{position:absolute;top:-6px;right:-5px;min-width:16px;height:16px;padding:0 4px;border-radius:99px;background:#9b7430;color:#fff;font-size:10px;line-height:16px;text-align:center;font-weight:800}
    .mayar-bar-action:active{transform:scale(.95)}
    @media(max-width:420px){#mayarOrderBar{width:calc(100% - 14px)!important;padding:7px!important;gap:5px!important}#mayarOrderButton{padding:8px 8px!important;font-size:10px!important}.mayar-bar-action{width:34px;height:34px;flex-basis:34px;font-size:17px}}
    @media(max-width:420px){#mayarOrderBar{bottom:12px!important;width:calc(100% - 28px);padding:7px 10px;gap:8px;border-radius:11px}#mayarOrderBar .total{font-size:12px}#mayarOrderBar .total b{font-size:15px}#mayarOrderButton{padding:8px 10px;font-size:12px;border-radius:7px}}
    @media(max-width:1000px){.product-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
    @media(max-width:600px){.mayar-filter-toolbar{padding:7px;margin-bottom:8px}.mayar-filter-heading{display:none}.mayar-filter-fields{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.mayar-filter-sort{grid-column:1/-1}}
    @media(max-width:768px){.product-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.product-grid .showcase-banner .product-img.default{height:190px}.product-grid .showcase-content{padding:10px}.product-grid .showcase-title{font-size:13px}}
    @media(max-width:600px){.mayar-detail{grid-template-columns:1fr}.mayar-detail img{height:220px}.mayar-box{padding:16px}.mayar-row{grid-template-columns:55px 1fr}.mayar-row>:last-child{grid-column:2}}
    @media(max-width:420px){.product-grid{gap:9px}.product-grid .showcase-banner .product-img.default{height:145px}.product-grid .showcase-content{padding:8px}#mayarOrderBar{padding-inline:10px}#mayarOrderButton{padding:11px 10px;font-size:13px}#mayarOrderBar .total{font-size:12px}}
    #mayarBackToTop{position:fixed;right:18px;bottom:82px;z-index:9997;width:42px;height:42px;display:grid;place-items:center;border:1px solid #d9bd83;border-radius:50%;background:linear-gradient(145deg,#68263b,#3d1223);color:#f4d89d;box-shadow:0 5px 16px rgba(61,18,35,.28),inset 0 1px 0 rgba(255,255,255,.16);font-size:22px;font-weight:700;line-height:1;cursor:pointer;opacity:0;visibility:hidden;transform:translateY(8px);transition:opacity .2s,transform .2s,visibility .2s,box-shadow .2s}
    #mayarBackToTop.visible{opacity:1;visibility:visible;transform:translateY(0)}
    #mayarBackToTop:hover{transform:translateY(-3px);box-shadow:0 8px 20px rgba(61,18,35,.34),inset 0 1px 0 rgba(255,255,255,.2)}
    #mayarBackToTop:active{transform:translateY(0) scale(.94)}
    #mayarBackToTop:focus-visible{outline:2px solid #9b7430;outline-offset:3px}
    @media(max-width:768px){#mayarBackToTop{right:12px;bottom:70px;width:38px;height:38px;font-size:20px}}

    /* MAYAR KOZMETIK - تحسين شامل لمظهر بطاقات المنتجات */
    .product-grid .showcase{
      display:flex!important;flex-direction:column;min-height:100%;
      overflow:hidden;background:#fff;border:1px solid #eee5dc;border-radius:15px;
      box-shadow:0 3px 13px rgba(66,35,39,.055);
      transition:transform .2s ease,box-shadow .2s ease,border-color .2s ease
    }
    .product-grid .showcase:hover{
      transform:translateY(-3px);border-color:#d9bd83;
      box-shadow:0 9px 22px rgba(66,35,39,.11)
    }
    .product-grid .showcase-banner{
      display:flex;align-items:center;justify-content:center;
      width:100%;height:clamp(155px,22vw,230px);padding:9px;
      background:linear-gradient(180deg,#fff 0%,#fcfaf7 100%);
      border-bottom:1px solid #f2ece5
    }
    .product-grid .showcase-banner .product-img.default{
      width:100%;height:100%;object-fit:contain;mix-blend-mode:multiply
    }
    .product-grid .showcase-content{
      display:flex;flex:1;flex-direction:column;align-items:stretch;
      padding:12px 13px 13px!important;gap:5px
    }
    .product-grid .showcase-title{
      min-height:2.9em;margin:0 0 3px!important;
      color:#b18a43!important;font-size:15px!important;
      font-weight:800!important;line-height:1.55!important
    }
    .product-grid .showcase-category{display:none!important}
    .product-grid .showcase-content p:not(.price){
      color:#81777a;font-size:12px;line-height:1.65
    }
    .product-grid .price-box{
      display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;
      margin:7px 0 3px;padding-top:8px;border-top:1px solid #f1eae2
    }
    .product-grid .price-box .price{
      margin:0;color:#4a1729!important;font-size:18px!important;
      font-weight:900!important;letter-spacing:.1px
    }
    .product-grid .price-box del{color:#aaa;font-size:12px}
    .product-grid .mayar-actions{margin-top:auto;padding-top:9px;gap:7px}
    .product-grid .mayar-actions button{
      min-height:40px;border-radius:10px;font-size:12px;
      transition:filter .15s ease,transform .15s ease
    }
    .product-grid .mayar-actions button:active{transform:scale(.97)}
    .product-grid .mayar-add{
      background:linear-gradient(135deg,#5a1d35,#3e1225);
      box-shadow:0 3px 8px rgba(74,23,41,.16)
    }
    .product-grid .mayar-fav{width:40px;flex:0 0 40px;border:1px solid #f0dfe4}
    .product-grid .mayar-view{border:1px solid #eadfce}
    .mayar-recent-card{border-radius:13px;box-shadow:0 2px 10px rgba(66,35,39,.05)}
    .mayar-recent-card b{color:#b18a43!important;font-weight:800}
    .mayar-recent-card span{color:#4a1729!important;font-weight:800}
    @media(max-width:768px){
      .product-grid .showcase-banner{height:clamp(145px,36vw,190px);padding:7px}
      .product-grid .showcase-banner .product-img.default{height:100%!important}
      .product-grid .showcase-content{padding:9px!important}
      .product-grid .showcase-title{font-size:13px!important;min-height:3em}
      .product-grid .price-box .price{font-size:16px!important}
      .product-grid .mayar-actions button{min-height:38px;padding:8px 9px}
    }
    @media(max-width:420px){
      .product-grid{gap:9px}
      .product-grid .showcase{border-radius:12px}
      .product-grid .showcase-banner{height:145px;padding:6px}
      .product-grid .showcase-content{padding:8px!important}
      .product-grid .showcase-title{font-size:12px!important}
      .product-grid .price-box{gap:5px;margin-top:5px;padding-top:6px}
      .product-grid .price-box .price{font-size:15px!important}
      .product-grid .mayar-actions{gap:5px;padding-top:7px}
      .product-grid .mayar-actions button{min-height:36px;font-size:11px;padding:7px}
      .product-grid .mayar-fav{width:36px;flex-basis:36px}
    }
  `;

  document.head.append(style);
}

function renderCategories() {
  const grid = $(".product-grid");
  if (!grid) return;
  $("#mayarCategories")?.remove();

  const cosmeticGroups = new Map();
  items.filter(p => p.type === "cosmetic").forEach(p =>
    categoryLabels(p.category).forEach(label => cosmeticGroups.set(label, (cosmeticGroups.get(label) || 0) + 1))
  );
  const section = document.createElement("section");
  section.id = "mayarCategories";
  section.className = "mayar-category-section";
  const perfumeButtons = perfumeGroups
    .filter(group => group.active !== false)
    .map(group => `<button type="button" class="mayar-category" data-category="gender:${esc(group.id)}"><span class="mayar-category-name">${esc(group.label)}</span></button>`)
    .join("");
  const cosmeticButtons = [...cosmeticGroups.keys()].map(name =>
    `<button type="button" class="mayar-category" data-category="cosmetic:${esc(name)}"><span class="mayar-category-name">${esc(name)}</span></button>`
  ).join("");
  section.innerHTML = `
    <h2>تسوق حسب الفئة</h2>
    <div class="mayar-categories">
      <button type="button" class="mayar-category active" data-category="all"><span class="mayar-category-name">جميع المنتجات</span></button>
      ${perfumeButtons}
      ${cosmeticButtons}
    </div>`;
  grid.parentElement.insertBefore(section, grid);
  section.addEventListener("click", e => {
    const button = e.target.closest("[data-category]");
    if (!button) return;
    activeCategory = button.dataset.category;
    section.querySelectorAll(".mayar-category").forEach(x => x.classList.toggle("active", x === button));
    applyFilters();
  });
}
function applyFilters() {
  const grid = $(".product-grid");
  if (!grid) return;
  grid.querySelectorAll(".mayar-search-group-title").forEach(node => node.remove());
  const min = minPriceFilter === "" ? null : Number(minPriceFilter);
  const max = maxPriceFilter === "" ? null : Number(maxPriceFilter);
  const ordered = [...items];
  if (sortMode === "price-asc") ordered.sort((a,b) => (Number(a.price) || 0) - (Number(b.price) || 0));
  if (sortMode === "price-desc") ordered.sort((a,b) => (Number(b.price) || 0) - (Number(a.price) || 0));
  if (sortMode === "name") ordered.sort((a,b) => String(a.name).localeCompare(String(b.name),"ar"));
  const nameMatches = [];
  const descriptionMatches = [];
  ordered.forEach(p => {
    const card = [...grid.children].find(node => node.classList?.contains("showcase") && node.dataset.productId === String(p.id));
    if (!card) return;
    const cats = p.type === "perfume" ? [p.genderLabel || "العطور"] : categoryLabels(p.category);
    const catOK = activeCategory === "all" || (activeCategory.startsWith("gender:") ? p.type === "perfume" && String(p.genderId || "") === activeCategory.slice(7) : p.type === "cosmetic" && cats.includes(activeCategory.slice(9)));
    const nameText = String(p.name || "").toLocaleLowerCase("ar");
    const descriptionText = [p.description, ...cats].join(" ").toLocaleLowerCase("ar");
    const nameOK = !activeSearch || nameText.includes(activeSearch);
    const descriptionOK = !activeSearch || descriptionText.includes(activeSearch);
    const price = p.price == null ? null : Number(p.price);
    const minOK = min === null || (Number.isFinite(price) && price >= min);
    const maxOK = max === null || (Number.isFinite(price) && price <= max);
    const matchesBase = catOK && minOK && maxOK;
    card.hidden = true;
    if (!matchesBase) return;
    if (nameOK) nameMatches.push(card);
    else if (descriptionOK) descriptionMatches.push(card);
  });
  const appendGroup = (label, cards) => {
    if (!cards.length) return;
    const heading = document.createElement("div");
    heading.className = "mayar-search-group-title";
    heading.textContent = label;
    grid.append(heading, ...cards);
    cards.forEach(card => { card.hidden = false; });
  };
  if (activeSearch) {
    appendGroup("المنتجات المطابقة في الاسم", nameMatches);
    appendGroup("نتائج مطابقة في الوصف", descriptionMatches);
  } else {
    ordered.forEach(p => {
      const card = [...grid.children].find(node => node.classList?.contains("showcase") && node.dataset.productId === String(p.id));
      if (!card) return;
      const cats = p.type === "perfume" ? [p.genderLabel || "العطور"] : categoryLabels(p.category);
      const catOK = activeCategory === "all" || (activeCategory.startsWith("gender:") ? p.type === "perfume" && String(p.genderId || "") === activeCategory.slice(7) : p.type === "cosmetic" && cats.includes(activeCategory.slice(9)));
      const price = p.price == null ? null : Number(p.price);
      const minOK = min === null || (Number.isFinite(price) && price >= min);
      const maxOK = max === null || (Number.isFinite(price) && price <= max);
      card.hidden = !(catOK && minOK && maxOK);
      grid.append(card);
    });
  }
  const visibleCount = nameMatches.length + descriptionMatches.length;
  const hasVisible = activeSearch ? visibleCount > 0 : [...grid.children].some(node => node.classList?.contains("showcase") && !node.hidden);
  let empty = $("#mayarFilterEmpty");
  if (!empty) {
    empty = document.createElement("p");
    empty.id = "mayarFilterEmpty";
    empty.className = "mayar-filter-empty";
    empty.textContent = "لا توجد منتجات تطابق البحث أو الفلاتر المحددة."; 
    grid.insertAdjacentElement("afterend", empty);
  }
  empty.hidden = hasVisible;
}
function renderFilterToolbar(grid) {
  $("#mayarFilterToolbar")?.remove();
  const toolbar = document.createElement("section");
  toolbar.id = "mayarFilterToolbar";
  toolbar.className = "mayar-filter-toolbar";
  toolbar.innerHTML = '<div class="mayar-filter-heading">ابحث وحدد ما يناسبك</div><div class="mayar-filter-fields"><label class="mayar-filter-sort"><span>ترتيب المنتجات</span><select id="mayarSort"><option value="default">الترتيب الافتراضي</option><option value="price-asc">السعر: من الأقل للأعلى</option><option value="price-desc">السعر: من الأعلى للأقل</option><option value="name">الاسم: أ–ي</option></select></label><label><span>السعر من (₺)</span><input id="mayarMinPrice" type="number" min="0" inputmode="numeric" placeholder="الأقل"></label><label><span>السعر إلى (₺)</span><input id="mayarMaxPrice" type="number" min="0" inputmode="numeric" placeholder="الأعلى"></label><button type="button" id="mayarClearFilters">مسح الفلاتر</button></div>';
  grid.parentElement.insertBefore(toolbar, grid);
  $("#mayarSort").value = sortMode;
  toolbar.addEventListener("input", event => {
    if (event.target.id === "mayarMinPrice") minPriceFilter = event.target.value;
    if (event.target.id === "mayarMaxPrice") maxPriceFilter = event.target.value;
    applyFilters();
  });
  toolbar.addEventListener("change", event => {
    if (event.target.id === "mayarSort") sortMode = event.target.value;
    applyFilters();
  });
  $("#mayarClearFilters").addEventListener("click", () => {
    minPriceFilter = ""; maxPriceFilter = ""; sortMode = "default"; activeCategory = "all"; activeSearch = "";
    const search = $(".search-field"); if (search) search.value = "";
    $("#mayarMinPrice").value = ""; $("#mayarMaxPrice").value = ""; $("#mayarSort").value = "default";
    $("#mayarCategories")?.querySelectorAll(".mayar-category").forEach(button => button.classList.toggle("active", button.dataset.category === "all"));
    applyFilters();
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
  const barFavCount = $("#mayarBarFavCount");
  const barCartCount = $("#mayarBarCartCount");
  if (barFavCount) barFavCount.textContent = favorites.length;
  if (barCartCount) barCartCount.textContent = count;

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

function add(id, options = {}) {
  const p = getItem(id);
  if (!p) return;
  const intensityId = options.intensityId || p.defaultIntensityId || "";
  const sizeId = options.sizeId || p.defaultSizeId || "";
  const priceRow = p.type === "perfume"
    ? perfumePrices.find(x => String(x.perfume_id) === String(p.sourceId) &&
        String(x.intensity_id) === String(intensityId) &&
        String(x.size_id) === String(sizeId))
    : null;
  const unitPrice = p.type === "perfume"
    ? (priceRow ? Number(priceRow.price) : null)
    : (Number(p.price) || 0);
  if (p.type === "perfume" && (!Number.isFinite(unitPrice) || unitPrice < 0)) {
    toast("هذا الخيار غير متوفر حالياً، اختر تركيزاً وحجماً آخر");
    return;
  }
  const intensity = perfumeIntensities.find(x => String(x.id) === String(intensityId));
  const size = perfumeSizes.find(x => String(x.id) === String(sizeId));
  const key = [id, intensityId, sizeId].join("|");
  const found = cart.find(x => x.key === key);
  if (found) found.qty++;
  else cart.push({
    id, key, qty:1, unitPrice,
    intensityId: intensityId || null,
    intensityName: intensity?.name || "",
    sizeId: sizeId || null,
    sizeName: size?.label || size?.name || ""
  });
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

function productUrl(id) {
  const url = new URL(window.location.href);
  url.searchParams.set("product", id);
  url.hash = "";
  return url.toString();
}

async function copyProductLink(id) {
  const url = productUrl(id);
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
    } else {
      const field = document.createElement("textarea");
      field.value = url;
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.append(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }
    toast("تم نسخ رابط المنتج");
  } catch (error) {
    console.error("Copy product link failed:", error);
    toast("تعذر نسخ الرابط، حاول مرة أخرى");
  }
}

function details(id) {
  const p = getItem(id);
  if (!p) return;
  rememberRecentProduct(p.id);
  const isPerfume = p.type === "perfume";
  const intensityOptions = isPerfume ? perfumeIntensities.filter(x => x.active !== false) : [];
  const sizeOptions = isPerfume ? perfumeSizes.filter(x => x.active !== false) : [];
  const defaultIntensity = String(p.defaultIntensityId || intensityOptions[0]?.id || "");
  const defaultSize = String(p.defaultSizeId || sizeOptions[0]?.id || "");
  const initialPrice = isPerfume
    ? perfumePrices.find(x => String(x.perfume_id) === String(p.sourceId) &&
        String(x.intensity_id) === defaultIntensity && String(x.size_id) === defaultSize)?.price
    : p.price;
  layer(`<div class="mayar-detail">
    <img src="${esc(imgUrl(p.image))}" alt="${esc(p.name)}" onerror="this.style.visibility='hidden'">
    <div><p>${esc(categoryLabels(p.category).join("، "))}</p><h2>${esc(p.name)}</h2>
    ${p.description ? `<p>${esc(p.description)}</p>` : ""}
    ${isPerfume ? `
      <label class="mayar-option-label" for="mayarIntensity">تركيز العطر</label>
      <select id="mayarIntensity" class="mayar-option">
        ${intensityOptions.map(x=>`<option value="${esc(x.id)}" ${String(x.id)===defaultIntensity?"selected":""}>${esc(x.name)}</option>`).join("")}
      </select>
      <label class="mayar-option-label" for="mayarSize">حجم العبوة</label>
      <select id="mayarSize" class="mayar-option">
        ${sizeOptions.map(x=>`<option value="${esc(x.id)}" ${String(x.id)===defaultSize?"selected":""}>${esc(x.label||x.name)}</option>`).join("")}
      </select>
    ` : ""}
    <div class="mayar-price" id="mayarDetailPrice">${money(initialPrice)}</div>
    <div class="mayar-actions">
      <button class="mayar-add" data-do="add" data-id="${esc(id)}">أضف إلى السلة</button>
      <button class="mayar-fav" data-do="fav" data-id="${esc(id)}">♡ المفضلة</button>
      <button class="mayar-copy-link" data-do="copy-link" data-id="${esc(id)}">نسخ رابط المنتج</button>
    </div></div></div>`);
  if (isPerfume) {
    const updatePrice = () => {
      const intensityId = $("#mayarIntensity")?.value;
      const sizeId = $("#mayarSize")?.value;
      const row = perfumePrices.find(x => String(x.perfume_id) === String(p.sourceId) &&
        String(x.intensity_id) === String(intensityId) &&
        String(x.size_id) === String(sizeId));
      const validPrice = row && Number.isFinite(Number(row.price)) && Number(row.price) >= 0;
      const priceEl = $("#mayarDetailPrice");
      if (priceEl) priceEl.textContent = validPrice ? money(Number(row.price)) : "هذا الخيار غير متوفر";
      const addButton = $("#mayarContent .mayar-add");
      if (addButton) addButton.disabled = !validPrice;
    };
    $("#mayarIntensity")?.addEventListener("change", updatePrice);
    $("#mayarSize")?.addEventListener("change", updatePrice);
    updatePrice();
  }
}

function showCart() {
  const rows = cart.map(x => ({...x,p:getItem(x.id)})).filter(x => x.p);
  const total = rows.reduce((sum,x) => sum + (Number(x.unitPrice ?? x.p.price)||0)*x.qty,0);
  layer(`<h2>سلة التسوق</h2>
    ${rows.length ? rows.map(x => `<div class="mayar-row">
      <img src="${esc(imgUrl(x.p.image))}" onerror="this.style.visibility='hidden'" alt="">
      <div><b>${esc(x.p.name)}</b>
      ${x.intensityName ? `<div>التركيز: ${esc(x.intensityName)}</div>` : ""}
      ${x.sizeName ? `<div>الحجم: ${esc(x.sizeName)}</div>` : ""}
      <div class="mayar-row-meta">
        <div class="mayar-row-price">${money(x.unitPrice ?? x.p.price)}</div>
        <div class="mayar-qty-controls" aria-label="تغيير الكمية">
          <button type="button" data-do="minus" data-key="${esc(x.key||x.id)}" aria-label="تقليل الكمية">−</button>
          <span class="mayar-qty-value">${x.qty}</span>
          <button type="button" data-do="plus" data-key="${esc(x.key||x.id)}" aria-label="زيادة الكمية">+</button>
        </div>
      </div></div>
      <button data-do="remove" data-key="${esc(x.key||x.id)}">حذف</button>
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
  card.dataset.productId = String(p.id);

  const banner = document.createElement("div");
  banner.className = "showcase-banner";
  banner.style.cursor = "pointer";

  const image = document.createElement("img");
  image.className = "product-img default";
  image.alt = p.name;
  image.loading = index < 4 ? "eager" : "lazy";
  image.decoding = "async";

  const src = imgUrl(p.image);
  const secondSrc = imgUrl(p.secondImage);

  if (src) image.src = src;
  else image.style.visibility = "hidden";

  image.onerror = () => {
    image.onerror = null;
    image.style.visibility = "hidden";
  };

  if (secondSrc && secondSrc !== src) {
    const alternate = document.createElement("img");
    alternate.className = "product-img hover";
    alternate.alt = p.name;
    alternate.loading = "lazy";
    alternate.decoding = "async";
    alternate.src = secondSrc;
    alternate.onerror = () => alternate.remove();
    banner.append(image, alternate);
  } else {
    banner.append(image);
  }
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

  const primaryAction = p.type === "perfume"
    ? `<button class="mayar-add" data-do="details" data-id="${esc(p.id)}">اختر التركيز والحجم</button>`
    : `<button class="mayar-add" data-do="add" data-id="${esc(p.id)}">أضف إلى السلة</button>`;

  actions.innerHTML = `
    ${primaryAction}
    <button class="mayar-fav" data-do="fav" data-id="${esc(p.id)}">♡ المفضلة</button>
    <button class="mayar-view" data-do="details" data-id="${esc(p.id)}">التفاصيل</button>
    <button class="mayar-copy-link" data-do="copy-link" data-id="${esc(p.id)}">نسخ الرابط</button>`;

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

    addButton.onclick = () => product.type === "perfume" ? details(product.id) : add(product.id);

    section.hidden = false;

  } catch (error) {
    console.error("Featured product loading error:", error);
    section.hidden = true;
  }
}

function cartTotal() {
  return cart.reduce((sum,row) => {
    const p = getItem(row.id);
    return sum + (p ? (Number(row.unitPrice ?? p.price)||0)*row.qty : 0);
  },0);
}

function updateOrderBar() {
  const total = $("#mayarBarTotal");
  const button = $("#mayarOrderButton");
  const progress = $("#mayarShippingProgress");
  const amount = cartTotal();

  if (total) total.textContent = money(amount);
  if (button) button.disabled = cart.length === 0;
  if (progress) {
    if (freeShippingThreshold && freeShippingThreshold > 0) {
      progress.hidden = false;
      const percent = Math.min(100, amount / freeShippingThreshold * 100);
      const remaining = Math.max(0, freeShippingThreshold - amount);
      progress.innerHTML = amount >= freeShippingThreshold
        ? '<strong>ممتاز! حصلت على شحن مجاني 🎉</strong><div class="track"><div class="fill" style="width:100%"></div></div>'
        : '<span>أضف بقيمة <strong>' + money(remaining) + '</strong> لتحصل على شحن مجاني</span><div class="track"><div class="fill" style="width:' + percent.toFixed(1) + '%"></div></div>';
    } else {
      progress.hidden = true;
      progress.textContent = "";
    }
  }
}

function createOrderBar() {
  if ($("#mayarOrderBar")) return;

  const bar = document.createElement("div");
  bar.id = "mayarOrderBar";

  bar.innerHTML = `<button class="mayar-bar-action" id="mayarBarFavorites" type="button" aria-label="المفضلة" title="المفضلة">♡<span class="count" id="mayarBarFavCount">0</span></button>
    <button class="mayar-bar-action" id="mayarBarCart" type="button" aria-label="السلة" title="السلة">🛍️<span class="count" id="mayarBarCartCount">0</span></button>
    <div class="total">المجموع: <b id="mayarBarTotal">0 ₺</b></div>
    <button id="mayarOrderButton" type="button">إرسال الطلب عبر واتساب</button>
    <div id="mayarShippingProgress" hidden></div>`;

  document.body.append(bar);
  $("#mayarOrderButton").addEventListener("click", sendWhatsAppOrder);
  $("#mayarBarFavorites").addEventListener("click", showFav);
  $("#mayarBarCart").addEventListener("click", showCart);

  updateOrderBar();
}

async function sendWhatsAppOrder() {
  const rows = cart.map(x => ({...x,p:getItem(x.id)})).filter(x => x.p);

  if (!rows.length) {
    toast("السلة فارغة");
    return;
  }

  // Recheck perfume prices against the latest catalog before recording the order.
  for (const row of rows) {
    if (row.p.type !== "perfume") continue;
    const currentPrice = perfumePrices.find(x =>
      String(x.perfume_id) === String(row.p.sourceId) &&
      String(x.intensity_id) === String(row.intensityId) &&
      String(x.size_id) === String(row.sizeId)
    );
    if (!currentPrice || !Number.isFinite(Number(currentPrice.price)) || Number(currentPrice.price) < 0) {
      toast("تغيّر سعر أحد خيارات العطور أو لم يعد متاحاً. افتح المنتج واختر الخيارات من جديد.");
      showCart();
      return;
    }
    row.unitPrice = Number(currentPrice.price);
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
      unit_price:Number(x.unitPrice ?? x.p.price)||0,
      intensity:x.intensityName||null,
      size:x.sizeName||null,
      line_total:(Number(x.unitPrice ?? x.p.price)||0)*x.qty
    }));

    const {data,error} = await db.rpc("create_store_order",{
      p_items:orderItems,p_total:total
    });

    if (error) throw error;

    const number = Number(data);

    if (!Number.isInteger(number) || number < 11111)
      throw new Error("Sipariş numarası alınamadı.");

    const shippingStatus = freeShippingThreshold && total >= freeShippingThreshold
      ? "مجاني 🎉"
      : "يُحدد عند تأكيد عنوان التوصيل";

    const message = [
      "✨ MAYAR KOZMETIK",
      "ملخص طلب جديد",
      "━━━━━━━━━━━━━━━━━━",
      "رقم الطلب: " + number,
      "",
      "تفاصيل المنتجات:",
      "",
      ...rows.flatMap((x,index) => [
        (index + 1) + ") " + x.p.name,
        ...(x.intensityName ? ["   • التركيز: " + x.intensityName] : []),
        ...(x.sizeName ? ["   • حجم العبوة: " + x.sizeName] : []),
        "   • السعر: " + money(x.unitPrice ?? x.p.price),
        "   • الكمية: " + x.qty,
        "   • المجموع: " + money((Number(x.unitPrice ?? x.p.price)||0)*x.qty),
        ""
      ]),
      "━━━━━━━━━━━━━━━━━━",
      "إجمالي المنتجات: " + money(total),
      "الشحن: " + shippingStatus,
      "",
      "يرجى تأكيد الطلب وتفاصيل التوصيل.",
      "شكراً لثقتكم بـ MAYAR KOZMETIK 💛"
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

function createBackToTop() {
  if ($("#mayarBackToTop")) return;
  const button = document.createElement("button");
  button.id = "mayarBackToTop";
  button.type = "button";
  button.setAttribute("aria-label", "العودة إلى أعلى الصفحة");
  button.title = "العودة إلى الأعلى";
  button.textContent = "↑";
  button.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  document.body.append(button);
  const update = () => button.classList.toggle("visible", window.scrollY > 420);
  window.addEventListener("scroll", update, { passive: true });
  update();
}

function bind() {
  document.addEventListener("click",event => {
    const button = event.target.closest("[data-do]");

    if (button) {
      event.preventDefault();

      const id = button.dataset.id;
      const action = button.dataset.do;

      if (action === "add") add(id, {
        intensityId: $("#mayarIntensity")?.value,
        sizeId: $("#mayarSize")?.value
      });

      if (action === "fav") {
        fav(id);

        if ($("#mayarLayer")?.classList.contains("open") &&
            $("#mayarContent h2")?.textContent === "المفضلة") showFav();
      }

      if (action === "details") details(id);
      if (action === "copy-link") copyProductLink(id);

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
  createBackToTop();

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
    const shippingSetting = await db.from("store_settings")
      .select("value")
      .eq("key", "free_shipping_threshold")
      .maybeSingle();
    if (shippingSetting.error) {
      console.warn("Kargo ücretsiz eşik ayarı okunamadı; ürünler yüklenmeye devam edecek:", shippingSetting.error);
      freeShippingThreshold = null;
    } else {
      const configuredAmount = shippingSetting.data?.value;
      const threshold = configuredAmount && typeof configuredAmount === "object"
        ? configuredAmount.amount
        : configuredAmount;
      freeShippingThreshold = Number(threshold) > 0 ? Number(threshold) : null;
    }
    updateOrderBar();
    const [c,p,groupsResult,i,z,pr] = await Promise.all([
      db.from("whatsapp_products").select("*"),
      db.from("perfumes").select("*"),
      db.from("categories").select("id,label,type,active,sort_order").eq("type","gender").eq("active",true).order("sort_order"),
      db.from("perfume_intensities").select("id,name,active,sort_order").eq("active",true).order("sort_order"),
      db.from("perfume_sizes").select("id,label,active,sort_order").eq("active",true).order("sort_order"),
      db.from("perfume_prices").select("id,perfume_id,intensity_id,size_id,price")
    ]);

    for (const result of [c,p,i,z,pr]) {
      if (result.error) throw result.error;
    }
    perfumeGroups = groupsResult.data || [];

    const cosmetics = (c.data||[])
      .filter(x=>x.active!==false)
      .map(x=>({
        id:"c-"+x.id,
        type:"cosmetic",
        name:x.name_ar||x.name||"منتج",
        image:x.img,
        secondImage:x.image2_url||x.img2||x.second_image_url||x.image_url_2||x.image_2||x.secondary_image||"",
        category:x.category||"مستحضرات التجميل",
        price:x.price==null?null:Number(x.price),
        description:x.description_ar||x.description||""
      }));

    perfumeIntensities = i.data || [];
    perfumeSizes = z.data || [];
    perfumePrices = pr.data || [];
    const perfumes=(p.data||[])
      .filter(x=>x.active!==false)
      .map(x=>{
        const row=perfumePrices.find(y=>
          String(y.perfume_id)===String(x.id) &&
          perfumeIntensities.some(v=>String(v.id)===String(y.intensity_id)) &&
          perfumeSizes.some(v=>String(v.id)===String(y.size_id))
        );
        return {
          id:"p-"+x.id,
          sourceId:x.id,
          type:"perfume",
          genderId:x.gender_id == null ? "" : String(x.gender_id),
          genderLabel:perfumeGroups.find(g => String(g.id) === String(x.gender_id))?.label || "العطور",
          defaultIntensityId:row?.intensity_id || perfumeIntensities[0]?.id,
          defaultSizeId:row?.size_id || perfumeSizes[0]?.id,
          name:x.name_ar||x.name||"عطر",
          image:x.image_url||x.img,
          secondImage:x.image2_url||x.img2||x.second_image_url||x.image_url_2||x.image_2||x.secondary_image||"",
          category:perfumeGroups.find(g => String(g.id) === String(x.gender_id))?.label || "العطور",
          price:row ? Number(row.price) : null,
          description:x.description_ar||x.description||""
        };
      });

    items=[...cosmetics,...perfumes];
    activeCategory = "all";

    const sharedProductId = new URLSearchParams(window.location.search).get("product");
    if (sharedProductId && items.some(item => String(item.id) === sharedProductId)) details(sharedProductId);

    await renderFeaturedProduct();

    grid.innerHTML="";

    if (!items.length) {
      grid.innerHTML=`<p style="grid-column:1/-1;text-align:center;padding:30px">لا توجد منتجات حالياً</p>`;
      updateCounts();
      return;
    }

    renderCategories();
    renderFilterToolbar(grid);

    items.forEach((p,index)=>grid.append(makeCard(p,index)));
    renderRecentProducts();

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
