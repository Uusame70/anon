
(() => {
"use strict";

/* MAYAR KOZMETIK - ARABIC SHOP */

const SUPABASE_URL = "https://mbzwxfyjqlfxdzadofbf.supabase.co";
const SUPABASE_KEY = "sb_publishable_JmjCfGzzpAraLjHB0AaoHQ_xKfZI6lY";
const B2 = "https://b2-image.usameismail70.workers.dev";

const CART_KEY = "mayar_cart_v1";
const FAV_KEY = "mayar_favorites_v1";

let items = [];
let cart = load(CART_KEY);
let favorites = load(FAV_KEY);
let activeCategory = "all";
let activeSearch = "";

const $ = (s, r = document) => r.querySelector(s);

const money = v => v == null || v === ""
    ? "السعر عند الطلب"
    : Number(v).toLocaleString("ar-TN") + " ل.ت";

function load(key) {
    try {
        const data = JSON.parse(localStorage.getItem(key));
        return Array.isArray(data) ? data : [];
    } catch (_) {
        return [];
    }
}

function save() {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
}

function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
        "&":"&amp;", "<":"&lt;", ">":"&gt;",
        '"':"&quot;", "'":"&#39;"
    }[c]));
}

/* IMAGE URL */

function imgUrl(value) {
    if (value == null) return "";

    let raw = String(value).trim();
    if (!raw) return "";

    if (
        (raw.startsWith("{") && raw.endsWith("}")) ||
        (raw.startsWith("[") && raw.endsWith("]"))
    ) {
        try {
            const parsed = JSON.parse(raw);
            raw = typeof parsed === "string"
                ? parsed
                : (
                    parsed.url ||
                    parsed.publicUrl ||
                    parsed.path ||
                    parsed.key ||
                    ""
                );
        } catch (_) {}

        if (!raw) return "";
    }

    if (
        raw.startsWith("/api/b2-image") ||
        raw.startsWith("api/b2-image")
    ) {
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

    if (/^(admin|whatsapp|perfume)\//i.test(raw)) {
        return B2 + "?key=" + encodeURIComponent(raw);
    }

    return new URL(raw, location.href).href;
}

function getItem(id) {
    return items.find(x => x.id === id);
}

/* CATEGORY TRANSLATIONS */

function categoryLabels(value) {
    const translations = {
        "perfume":"العطور",
        "perfumes":"العطور",
        "parfüm":"العطور",
        "parfum":"العطور",
        "عطور":"العطور",
        "العطور":"العطور",

        "cosmetics":"مستحضرات التجميل",
        "cosmetic":"مستحضرات التجميل",
        "kozmetik":"مستحضرات التجميل",
        "مستحضرات التجميل":"مستحضرات التجميل",

        "skincare":"منتجات العناية",
        "skin care":"منتجات العناية",
        "cilt bakımı":"منتجات العناية",
        "bakım ürünleri":"منتجات العناية",
        "bakim urunleri":"منتجات العناية",
        "bakım":"منتجات العناية",
        "care products":"منتجات العناية",
        "منتجات العناية":"منتجات العناية",

        "hair care":"العناية بالشعر",
        "haircare":"العناية بالشعر",
        "saç bakımı":"العناية بالشعر",

        "soap":"الصابون",
        "soaps":"الصابون",
        "sabun":"الصابون",
        "صابون":"الصابون",
        "الصابون":"الصابون",

        "incense":"البخور",
        "bukhoor":"البخور",
        "buhur":"البخور",
        "بخور":"البخور",
        "البخور":"البخور",

        "accessories":"الإكسسوارات",
        "jewellery":"الإكسسوارات",
        "jewelry":"الإكسسوارات",
        "aksesuar":"الإكسسوارات",
        "إكسسوارات":"الإكسسوارات",

        "gifts":"الهدايا",
        "gift":"الهدايا",
        "hediye":"الهدايا",
        "هدايا":"الهدايا"
    };

    const parts = String(value || "")
        .split(/[,،;|]+/)
        .map(x => x.trim())
        .filter(Boolean);

    const result = parts.map(part => {
        const key = part.toLocaleLowerCase("tr-TR");
        return translations[key] || part;
    });

    return [...new Set(result.length ? result : ["أخرى"])];
}

/* NOTIFICATION */

function toast(message) {
    let el = $("#mayarToast");

    if (!el) {
        el = document.createElement("div");
        el.id = "mayarToast";

        el.style.cssText = `
            position:fixed;
            bottom:25px;
            left:50%;
            transform:translateX(-50%);
            background:#4a1729;
            color:white;
            padding:13px 20px;
            border-radius:10px;
            z-index:10001;
            font-size:14px;
            direction:rtl;
            box-shadow:0 4px 20px #0002;
        `;

        document.body.append(el);
    }

    el.textContent = message;
    el.hidden = false;

    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.hidden = true, 2200);
}

/* CSS */

function styles() {
    if ($("#mayarStyles")) return;

    const style = document.createElement("style");
    style.id = "mayarStyles";

    style.textContent = `
        html, body {
            direction:rtl;
            text-align:right;
        }

        .product-minimal {
            display:none !important;
        }

        .notification-toast,
        .header-top,
        .desktop-navigation-menu,
        main > .banner,
        main > .category,
        .product-container .sidebar {
            display:none !important;
        }

        .product-container > .container {
            display:block !important;
            width:min(100% - 24px,1200px);
            margin:auto;
        }

        .product-main {
            width:100% !important;
            min-width:0;
        }

        .product-main > .title {
            direction:rtl;
            text-align:right;
            margin-bottom:20px;
        }

        /* CATEGORY SECTION */

        .mayar-category-section {
            margin:22px 0 28px;
            direction:rtl;
        }

        .mayar-category-section h2 {
            color:#4a1729;
            font-size:22px;
            margin:0 0 14px;
        }

        .mayar-categories {
            display:grid;
            grid-template-columns:repeat(6,minmax(0,1fr));
            gap:12px;
        }

        .mayar-category {
            border:1px solid #eee;
            border-radius:12px;
            padding:15px 8px;
            background:#fff;
            text-align:center;
            cursor:pointer;
            color:#4a1729;
            font:inherit;
            font-weight:700;
            transition:.2s;
        }

        .mayar-category:hover,
        .mayar-category.active {
            background:#4a1729;
            color:#fff;
            border-color:#4a1729;
        }

        .mayar-category-icon {
            display:block;
            font-size:25px;
            margin-bottom:7px;
        }

        .mayar-category small {
            display:block;
            margin-top:5px;
            font-weight:400;
            opacity:.75;
        }

        .mayar-category-name {
            font-size:13px;
            line-height:1.5;
        }

        /* PRODUCT GRID */

        .product-grid {
            display:grid;
            grid-template-columns:repeat(4,minmax(0,1fr));
            gap:18px;
            direction:rtl;
        }

        .product-grid > * {
            min-width:0;
        }

        .product-grid .showcase {
            min-width:0;
            direction:rtl;
            text-align:right;
        }

        .product-grid .showcase-banner {
            overflow:hidden;
            cursor:pointer;
        }

        /* ONLY FIRST IMAGE */

        .product-grid .showcase-banner .product-img.default {
            display:block !important;
            opacity:1 !important;
            visibility:visible;
            width:100%;
            height:230px;
            object-fit:contain;
            object-position:center;
            background:#fff;
        }

        .product-grid .showcase-banner .product-img.hover {
            display:none !important;
            opacity:0 !important;
            visibility:hidden !important;
        }

        .product-grid .showcase-banner:hover .product-img.default {
            display:block !important;
            opacity:1 !important;
            visibility:visible !important;
        }

        .product-grid .showcase-content {
            padding:12px;
            direction:rtl;
            text-align:right;
        }

        .product-grid .showcase-title {
            overflow-wrap:anywhere;
            line-height:1.6;
        }

        /* BUTTONS */

        .mayar-actions {
            display:flex;
            gap:7px;
            flex-wrap:wrap;
            margin-top:12px;
            direction:rtl;
        }

        .mayar-actions button {
            border:0;
            border-radius:9px;
            padding:10px 12px;
            cursor:pointer;
            font:inherit;
            font-size:13px;
            font-weight:700;
            direction:rtl;
        }

        .mayar-add {
            background:#4a1729;
            color:white;
            flex:1;
        }

        .mayar-fav {
            background:#f4e9ec;
            color:#7d243e;
        }

        .mayar-fav.active {
            background:#7d243e;
            color:white;
        }

        .mayar-view {
            background:#f1ece6;
            color:#4a1729;
        }

        /* MODAL */

        #mayarLayer {
            display:none;
            position:fixed;
            inset:0;
            background:#171017aa;
            z-index:10000;
            padding:15px;
            overflow:auto;
            align-items:center;
            justify-content:center;
            direction:rtl;
        }

        #mayarLayer.open {
            display:flex;
        }

        .mayar-box {
            background:white;
            color:#211b20;
            border-radius:16px;
            padding:22px;
            width:min(760px,100%);
            max-height:92vh;
            overflow:auto;
            position:relative;
            direction:rtl;
            text-align:right;
        }

        .mayar-x {
            float:left;
            border:0;
            border-radius:50%;
            width:35px;
            height:35px;
            font-size:22px;
            cursor:pointer;
            background:#f5eeee;
        }

        .mayar-detail {
            display:grid;
            grid-template-columns:1fr 1fr;
            gap:20px;
            align-items:center;
            direction:rtl;
        }

        .mayar-detail img {
            width:100%;
            height:300px;
            object-fit:contain;
            background:#faf8f6;
        }

        .mayar-detail h2 {
            font-size:24px;
            line-height:1.5;
        }

        .mayar-price {
            font-size:22px;
            font-weight:bold;
            color:#8a622d;
            margin:14px 0;
        }

        /* CART AND FAVORITES */

        .mayar-row {
            display:grid;
            grid-template-columns:65px 1fr auto;
            gap:10px;
            align-items:center;
            padding:12px 0;
            border-bottom:1px solid #eee;
            direction:rtl;
        }

        .mayar-row img {
            width:65px;
            height:65px;
            object-fit:contain;
        }

        .mayar-row button {
            border:0;
            border-radius:7px;
            padding:7px 10px;
            cursor:pointer;
            background:#f3eeee;
            color:#4a1729;
        }

        .mayar-total {
            text-align:left;
            font-weight:bold;
            font-size:20px;
            margin-top:18px;
        }

        .mayar-empty {
            text-align:center;
            padding:25px;
            color:#817780;
        }

        @media(max-width:1000px) {
            .product-grid {
                grid-template-columns:repeat(3,minmax(0,1fr));
            }
        }

        @media(max-width:900px) {
            .mayar-categories {
                grid-template-columns:repeat(3,minmax(0,1fr));
            }
        }

        @media(max-width:768px) {
            .product-grid {
                grid-template-columns:repeat(2,minmax(0,1fr));
                gap:12px;
            }

            .product-grid .showcase-banner .product-img.default {
                height:190px;
            }

            .product-grid .showcase-content {
                padding:10px;
            }

            .product-grid .showcase-title {
                font-size:13px;
            }
        }

        @media(max-width:600px) {
            .mayar-detail {
                grid-template-columns:1fr;
            }

            .mayar-detail img {
                height:220px;
            }

            .mayar-box {
                padding:16px;
            }

            .mayar-row {
                grid-template-columns:55px 1fr;
            }

            .mayar-row > :last-child {
                grid-column:2;
            }
        }

        @media(max-width:420px) {
            .product-grid {
                gap:9px;
            }

            .product-grid .showcase-banner .product-img.default {
                height:145px;
            }

            .product-grid .showcase-content {
                padding:8px;
            }

            .mayar-category {
                padding:12px 5px;
            }
        }
    `;

    document.head.append(style);
}

/* DYNAMIC CATEGORIES - MULTIPLE CATEGORIES PER PRODUCT */

function renderCategories() {
    const grid = $(".product-grid");
    if (!grid) return;

    $("#mayarCategories")?.remove();

    const groups = new Map();

    items.forEach(product => {
        categoryLabels(product.category).forEach(label => {
            groups.set(label, (groups.get(label) || 0) + 1);
        });
    });

    const icons = {
        "العطور":"🌸",
        "مستحضرات التجميل":"🧴",
        "منتجات العناية":"✨",
        "العناية بالبشرة":"🫧",
        "العناية بالشعر":"🫧",
        "الصابون":"🧼",
        "البخور":"🌿",
        "الإكسسوارات":"💎",
        "الهدايا":"🎁",
        "أخرى":"🛍️"
    };

    const section = document.createElement("section");
    section.id = "mayarCategories";
    section.className = "mayar-category-section";

    section.innerHTML = `
        <h2>تسوق حسب الفئة</h2>

        <div class="mayar-categories">

            <button type="button"
                class="mayar-category active"
                data-category="all">

                <span class="mayar-category-icon">🛍️</span>
                <span class="mayar-category-name">جميع المنتجات</span>
                <small>${items.length}</small>
            </button>

            ${[...groups.entries()].map(([name, count]) => `
                <button type="button"
                    class="mayar-category"
                    data-category="${esc(name)}">

                    <span class="mayar-category-icon">
                        ${icons[name] || "✨"}
                    </span>

                    <span class="mayar-category-name">
                        ${esc(name)}
                    </span>

                    <small>${count}</small>
                </button>
            `).join("")}

        </div>
    `;

    grid.parentElement.insertBefore(section, grid);

    section.addEventListener("click", event => {
        const button = event.target.closest("[data-category]");
        if (!button) return;

        activeCategory = button.dataset.category;

        section.querySelectorAll(".mayar-category").forEach(el => {
            el.classList.toggle("active", el === button);
        });

        applyFilters();
    });
}

/* SEARCH AND CATEGORY FILTER */

function applyFilters() {
    const grid = $(".product-grid");
    if (!grid) return;

    [...grid.children].forEach((card, index) => {
        const product = items[index];
        if (!product) return;

        const productCategories = categoryLabels(product.category);

        const matchesCategory =
            activeCategory === "all" ||
            productCategories.includes(activeCategory);

        const matchesSearch =
            product.name.toLocaleLowerCase("ar")
                .includes(activeSearch);

        card.hidden = !(matchesCategory && matchesSearch);
    });
}

/* MODAL */

function layer(html) {
    let el = $("#mayarLayer");

    if (!el) {
        el = document.createElement("div");
        el.id = "mayarLayer";

        el.innerHTML = `
            <section class="mayar-box">
                <button class="mayar-x" aria-label="إغلاق">×</button>
                <div id="mayarContent"></div>
            </section>
        `;

        document.body.append(el);

        el.addEventListener("click", event => {
            if (
                event.target === el ||
                event.target.closest(".mayar-x")
            ) close();
        });

        document.addEventListener("keydown", event => {
            if (event.key === "Escape") close();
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

/* COUNTERS */

function updateCounts() {
    const cartCount = cart.reduce((n, x) => n + x.qty, 0);

    document.querySelectorAll(
        ".header-user-actions .action-btn, .mobile-bottom-navigation .action-btn"
    ).forEach(button => {
        const icon = $("ion-icon", button)?.getAttribute("name") || "";

        if (icon.includes("heart")) {
            const count = $(".count", button);
            if (count) count.textContent = favorites.length;
            button.dataset.mayarAction = "favorites";
        }

        if (icon.includes("bag")) {
            const count = $(".count", button);
            if (count) count.textContent = cartCount;
            button.dataset.mayarAction = "cart";
        }
    });

    document.querySelectorAll(".mayar-fav[data-id]").forEach(button => {
        const active = favorites.includes(button.dataset.id);

        button.classList.toggle("active", active);
        button.textContent = active
            ? "♥ في المفضلة"
            : "♡ المفضلة";
    });
}

/* ADD TO CART */

function add(id) {
    if (!getItem(id)) return;

    const existing = cart.find(x => x.id === id);

    if (existing) existing.qty++;
    else cart.push({id, qty:1});

    save();
    updateCounts();
    toast("تمت إضافة المنتج إلى السلة");
}

/* FAVORITES */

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

/* PRODUCT DETAILS */

function details(id) {
    const p = getItem(id);
    if (!p) return;

    layer(`
        <div class="mayar-detail">

            <img
                src="${esc(imgUrl(p.image))}"
                alt="${esc(p.name)}"
                onerror="this.style.visibility='hidden'"
            >

            <div>
                <p>${esc(categoryLabels(p.category).join("، "))}</p>

                <h2>${esc(p.name)}</h2>

                ${p.description ? `<p>${esc(p.description)}</p>` : ""}

                <div class="mayar-price">
                    ${money(p.price)}
                </div>

                <div class="mayar-actions">

                    <button class="mayar-add"
                        data-do="add"
                        data-id="${esc(id)}">
                        أضف إلى السلة
                    </button>

                    <button
                        class="mayar-fav ${favorites.includes(id) ? "active" : ""}"
                        data-do="fav"
                        data-id="${esc(id)}">
                        ♡ المفضلة
                    </button>

                </div>
            </div>
        </div>
    `);
}

/* SHOW CART */

function showCart() {
    const rows = cart
        .map(x => ({...x, p:getItem(x.id)}))
        .filter(x => x.p);

    const total = rows.reduce(
        (sum, x) => sum + (Number(x.p.price) || 0) * x.qty,
        0
    );

    layer(`
        <h2>سلة التسوق</h2>

        ${rows.length ? rows.map(x => `
            <div class="mayar-row">

                <img
                    src="${esc(imgUrl(x.p.image))}"
                    onerror="this.style.visibility='hidden'"
                    alt=""
                >

                <div>
                    <b>${esc(x.p.name)}</b>
                    <div>${money(x.p.price)}</div>

                    <button data-do="minus" data-id="${esc(x.id)}">−</button>
                    ${x.qty}
                    <button data-do="plus" data-id="${esc(x.id)}">+</button>
                </div>

                <button data-do="remove" data-id="${esc(x.id)}">
                    حذف
                </button>

            </div>
        `).join("") : `
            <div class="mayar-empty">سلتك فارغة حالياً</div>
        `}

        <div class="mayar-total">
            المجموع: ${money(total)}
        </div>

        <p style="font-size:12px;color:#817780">
            يتم حفظ السلة على هذا الجهاز.
            لتأكيد الطلب يرجى التواصل مع المتجر.
        </p>
    `);
}

/* SHOW FAVORITES */

function showFav() {
    const rows = favorites.map(getItem).filter(Boolean);

    layer(`
        <h2>المفضلة</h2>

        ${rows.length ? rows.map(p => `
            <div class="mayar-row">

                <img
                    src="${esc(imgUrl(p.image))}"
                    onerror="this.style.visibility='hidden'"
                    alt=""
                >

                <div>
                    <b>${esc(p.name)}</b>
                    <div>${money(p.price)}</div>

                    <button data-do="details" data-id="${esc(p.id)}">
                        التفاصيل
                    </button>
                </div>

                <button data-do="fav" data-id="${esc(p.id)}">
                    حذف
                </button>

            </div>
        `).join("") : `
            <div class="mayar-empty">
                لا توجد منتجات في المفضلة بعد
            </div>
        `}
    `);
}

/* PRODUCT CARD - ONE IMAGE */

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
        console.warn("تعذر تحميل صورة المنتج:", p.id, p.image);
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

    link.onclick = event => {
        event.preventDefault();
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
        <button class="mayar-add"
            data-do="add"
            data-id="${esc(p.id)}">
            أضف إلى السلة
        </button>

        <button
            class="mayar-fav ${favorites.includes(p.id) ? "active" : ""}"
            data-do="fav"
            data-id="${esc(p.id)}">
            ♡ المفضلة
        </button>

        <button class="mayar-view"
            data-do="details"
            data-id="${esc(p.id)}">
            التفاصيل
        </button>
    `;

    content.append(category, link, priceBox, actions);
    card.append(banner, content);

    return card;
}

/* EVENTS */

function bind() {
    document.addEventListener("click", event => {
        const button = event.target.closest("[data-do]");

        if (button) {
            event.preventDefault();

            const id = button.dataset.id;
            const action = button.dataset.do;

            if (action === "add") add(id);

            if (action === "fav") {
                fav(id);

                if (
                    $("#mayarLayer")?.classList.contains("open") &&
                    $("#mayarContent h2")?.textContent === "المفضلة"
                ) showFav();
            }

            if (action === "details") details(id);

            if (action === "plus" || action === "minus") {
                const existing = cart.find(x => x.id === id);

                if (existing) {
                    existing.qty += action === "plus" ? 1 : -1;

                    if (existing.qty <= 0) {
                        cart = cart.filter(x => x.id !== id);
                    }

                    save();
                    updateCounts();
                    showCart();
                }
            }

            if (action === "remove") {
                cart = cart.filter(x => x.id !== id);
                save();
                updateCounts();
                showCart();
            }

            return;
        }

        const headerButton = event.target.closest("[data-mayar-action]");

        if (headerButton) {
            if (headerButton.dataset.mayarAction === "cart") showCart();
            if (headerButton.dataset.mayarAction === "favorites") showFav();
        }
    });
}

/* LOAD PRODUCTS FROM SUPABASE */

async function start() {
    styles();
    bind();

    document.documentElement.lang = "ar";
    document.documentElement.dir = "rtl";
    document.body.dir = "rtl";

    const searchField = $(".search-field");

    if (searchField) {
        searchField.placeholder = "ابحث عن منتج...";

        searchField.addEventListener("input", () => {
            activeSearch = searchField.value
                .trim()
                .toLocaleLowerCase("ar");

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

    if (title) {
        title.textContent = "منتجات MAYAR KOZMETIK";
    }

    grid.innerHTML = `
        <p style="grid-column:1/-1;text-align:center;padding:30px">
            جارٍ تحميل المنتجات...
        </p>
    `;

    const db = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
    );

    try {
        const [c, p, i, b, pr] = await Promise.all([

            db.from("whatsapp_products").select("*"),

            db.from("perfumes").select("*"),

            db.from("perfume_intensities")
                .select("*")
                .eq("active", true)
                .order("sort_order"),

            db.from("perfume_bottles")
                .select("*")
                .eq("active", true)
                .eq("size_id", 2)
                .order("sort_order"),

            db.from("perfume_prices")
                .select("*")
                .eq("size_id", 2)
        ]);

        for (const result of [c, p, i, b, pr]) {
            if (result.error) throw result.error;
        }

        /* COSMETICS */

        const cosmetics = (c.data || [])
            .filter(x => x.active !== false)
            .map(x => ({
                id:"c-" + x.id,

                name:
                    x.name_ar ||
                    x.name ||
                    "منتج",

                image:
                    x.img,

                /* Keep original categories; split them in categoryLabels() */
                category:
                    x.category || "مستحضرات التجميل",

                price:
                    x.price == null
                        ? null
                        : Number(x.price),

                description:
                    x.description_ar ||
                    x.description ||
                    ""
            }));

        /* PERFUMES */

        const intensities = i.data || [];
        const bottles = b.data || [];
        const prices = pr.data || [];

        const defaultIntensity = intensities[0];
        const defaultBottle = bottles[bottles.length - 1];

        const perfumes = (p.data || [])
            .filter(x => x.active !== false)
            .map(x => {
                const row = defaultIntensity && prices.find(y =>
                    String(y.perfume_id) === String(x.id) &&
                    String(y.intensity_id) === String(defaultIntensity.id)
                );

                return {
                    id:"p-" + x.id,

                    name:
                        x.name_ar ||
                        x.name ||
                        "عطر",

                    image:
                        x.image_url || x.img,

                    category:
                        "العطور",

                    price:
                        row
                            ? Number(row.price || 0) +
                              Number(defaultBottle?.price_diff || 0)
                            : null,

                    description:
                        x.description_ar ||
                        x.description ||
                        ""
                };
            });

        items = [...cosmetics, ...perfumes];

        grid.innerHTML = "";

        if (!items.length) {
            grid.innerHTML = `
                <p style="grid-column:1/-1;text-align:center;padding:30px">
                    لا توجد منتجات حالياً
                </p>
            `;
            return;
        }

        renderCategories();

        items.forEach((product, index) => {
            grid.append(makeCard(product, index));
        });

        applyFilters();
        updateCounts();

        console.log(
            "MAYAR KOZMETIK:",
            items.length,
            "products loaded"
        );

    } catch (error) {
        console.error("MAYAR product loading error:", error);

        grid.innerHTML = `
            <p style="grid-column:1/-1;text-align:center;padding:30px">
                تعذر تحميل المنتجات حالياً.
                يرجى المحاولة لاحقاً.
            </p>
        `;
    }
}

/* START */

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
} else {
    start();
}

})();
