
(() => {
"use strict";

const URL = "https://mbzwxfyjqlfxdzadofbf.supabase.co";
const KEY = "sb_publishable_JmjCfGzzpAraLjHB0AaoHQ_xKfZI6lY";
const B2 = "https://b2-image.usameismail70.workers.dev";
const CART_KEY = "mayar_cart_v1";
const FAV_KEY = "mayar_favorites_v1";

let items = [];
let cart = load(CART_KEY);
let favorites = load(FAV_KEY);

const $ = (s, r = document) => r.querySelector(s);
const money = v => v == null ? "Fiyat sorunuz" : Number(v).toLocaleString("tr-TR") + " ₺";

function load(k) {
    try {
        const x = JSON.parse(localStorage.getItem(k));
        return Array.isArray(x) ? x : [];
    } catch (_) {
        return [];
    }
}

function save() {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
}

function esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;",
        '"': "&quot;", "'": "&#39;"
    }[c]));
}

function imgUrl(v) {
    if (!v) return "";
    let x = String(v).trim();

    if (/^https?:\/\//i.test(x)) return x;
    if (x.startsWith("/")) return location.origin + x;

    if (/^(admin|whatsapp|perfume)\//i.test(x))
        return B2 + "?key=" + encodeURIComponent(x);

    return new URL(x, location.href).href;
}

function item(id) {
    return items.find(x => x.id === id);
}

function toast(t) {
    let e = $("#mayarToast");

    if (!e) {
        e = document.createElement("div");
        e.id = "mayarToast";
        e.style.cssText =
            "position:fixed;bottom:20px;left:50%;transform:translateX(-50%);" +
            "background:#4a1729;color:white;padding:12px 18px;" +
            "border-radius:10px;z-index:10001";
        document.body.append(e);
    }

    e.textContent = t;
    e.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => e.hidden = true, 2200);
}

function styles() {
    if ($("#mayarStyles")) return;

    let s = document.createElement("style");
    s.id = "mayarStyles";

    s.textContent = `
    .mayar-actions {
        display:flex;gap:7px;flex-wrap:wrap;margin-top:12px
    }
    .mayar-actions button {
        border:0;border-radius:8px;padding:10px 12px;
        cursor:pointer;font:inherit;font-size:13px;font-weight:700
    }
    .mayar-add {background:#4a1729;color:white;flex:1}
    .mayar-fav {background:#f4e9ec;color:#7d243e}
    .mayar-fav.active {background:#7d243e;color:white}
    .mayar-view {background:#f1ece6;color:#4a1729}

    #mayarLayer {
        display:none;position:fixed;inset:0;
        background:#171017aa;z-index:10000;padding:15px;
        overflow:auto;align-items:center;justify-content:center
    }
    #mayarLayer.open {display:flex}
    .mayar-box {
        background:white;color:#211b20;border-radius:16px;
        padding:22px;width:min(760px,100%);
        max-height:92vh;overflow:auto;position:relative
    }
    .mayar-x {
        float:right;border:0;border-radius:50%;
        width:35px;height:35px;font-size:22px;cursor:pointer
    }
    .mayar-detail {
        display:grid;grid-template-columns:1fr 1fr;
        gap:20px;align-items:center
    }
    .mayar-detail img {
        width:100%;height:300px;object-fit:contain;
        background:#faf8f6
    }
    .mayar-detail h2 {font-size:24px}
    .mayar-price {
        font-size:22px;font-weight:bold;
        color:#8a622d;margin:14px 0
    }
    .mayar-row {
        display:grid;grid-template-columns:65px 1fr auto;
        gap:10px;align-items:center;padding:12px 0;
        border-bottom:1px solid #eee
    }
    .mayar-row img {
        width:65px;height:65px;object-fit:contain
    }
    .mayar-row button {
        border:0;border-radius:7px;padding:7px;cursor:pointer
    }
    .mayar-total {
        text-align:right;font-weight:bold;
        font-size:20px;margin-top:18px
    }
    .mayar-empty {
        text-align:center;padding:25px;color:#817780
    }

    @media(max-width:600px) {
        .mayar-detail {grid-template-columns:1fr}
        .mayar-detail img {height:220px}
        .mayar-box {padding:16px}
        .mayar-row {grid-template-columns:55px 1fr}
        .mayar-row>:last-child {grid-column:2}
    }`;

    document.head.append(s);
}

function layer(html) {
    let e = $("#mayarLayer");

    if (!e) {
        e = document.createElement("div");
        e.id = "mayarLayer";
        e.innerHTML = `
            <section class="mayar-box">
                <button class="mayar-x" aria-label="Kapat">×</button>
                <div id="mayarContent"></div>
            </section>`;

        document.body.append(e);

        e.addEventListener("click", ev => {
            if (ev.target === e || ev.target.closest(".mayar-x"))
                close();
        });

        document.addEventListener("keydown", ev => {
            if (ev.key === "Escape") close();
        });
    }

    $("#mayarContent").innerHTML = html;
    e.classList.add("open");
    document.body.style.overflow = "hidden";
}

function close() {
    if ($("#mayarLayer"))
        $("#mayarLayer").classList.remove("open");

    document.body.style.overflow = "";
}

function updateCounts() {
    let c = cart.reduce((n, x) => n + x.qty, 0);

    document.querySelectorAll(
        ".header-user-actions .action-btn, .mobile-bottom-navigation .action-btn"
    ).forEach(b => {
        let icon = $("ion-icon", b)?.getAttribute("name") || "";

        if (icon.includes("heart")) {
            let n = $(".count", b);
            if (n) n.textContent = favorites.length;
            b.dataset.mayarAction = "favorites";
        }

        if (icon.includes("bag")) {
            let n = $(".count", b);
            if (n) n.textContent = c;
            b.dataset.mayarAction = "cart";
        }
    });

    document.querySelectorAll(".mayar-fav[data-id]").forEach(b => {
        let on = favorites.includes(b.dataset.id);
        b.classList.toggle("active", on);
        b.textContent = on ? "♥ Favorilerde" : "♡ Favori";
    });
}

function add(id) {
    if (!item(id)) return;

    let x = cart.find(x => x.id === id);

    if (x) x.qty++;
    else cart.push({id, qty:1});

    save();
    updateCounts();
    toast("Ürün sepete eklendi.");
}

function fav(id) {
    if (favorites.includes(id)) {
        favorites = favorites.filter(x => x !== id);
        toast("Favorilerden çıkarıldı.");
    } else {
        favorites.push(id);
        toast("Favorilere eklendi.");
    }

    save();
    updateCounts();
}

function details(id) {
    let p = item(id);
    if (!p) return;

    layer(`
        <div class="mayar-detail">
            <img src="${esc(imgUrl(p.image))}" alt="${esc(p.name)}">
            <div>
                <p>${esc(p.category)}</p>
                <h2>${esc(p.name)}</h2>
                ${p.description ? `<p>${esc(p.description)}</p>` : ""}
                <div class="mayar-price">${money(p.price)}</div>
                <div class="mayar-actions">
                    <button class="mayar-add" data-do="add" data-id="${esc(id)}">
                        Sepete ekle
                    </button>
                    <button class="mayar-fav ${favorites.includes(id) ? "active" : ""}"
                        data-do="fav" data-id="${esc(id)}">
                        ♡ Favori
                    </button>
                </div>
            </div>
        </div>
    `);
}

function showCart() {
    let rows = cart.map(x => ({...x, p:item(x.id)})).filter(x => x.p);

    let total = rows.reduce(
        (n, x) => n + (Number(x.p.price) || 0) * x.qty, 0
    );

    layer(`
        <h2>Alışveriş sepetim</h2>

        ${rows.length ? rows.map(x => `
            <div class="mayar-row">
                <img src="${esc(imgUrl(x.p.image))}">
                <div>
                    <b>${esc(x.p.name)}</b>
                    <div>${money(x.p.price)}</div>
                    <button data-do="minus" data-id="${esc(x.id)}">−</button>
                    ${x.qty}
                    <button data-do="plus" data-id="${esc(x.id)}">+</button>
                </div>
                <button data-do="remove" data-id="${esc(x.id)}">Kaldır</button>
            </div>
        `).join("") : `
            <div class="mayar-empty">Sepetiniz henüz boş.</div>
        `}

        <div class="mayar-total">Toplam: ${money(total)}</div>
        <p style="font-size:12px;color:#817780">
            Sepet bu tarayıcıda saklanır. Siparişinizi mağaza ile ayrıca
            iletişime geçerek tamamlayabilirsiniz.
        </p>
    `);
}

function showFav() {
    let rows = favorites.map(item).filter(Boolean);

    layer(`
        <h2>Favorilerim</h2>

        ${rows.length ? rows.map(p => `
            <div class="mayar-row">
                <img src="${esc(imgUrl(p.image))}">
                <div>
                    <b>${esc(p.name)}</b>
                    <div>${money(p.price)}</div>
                    <button data-do="details" data-id="${esc(p.id)}">
                        İncele
                    </button>
                </div>
                <button data-do="fav" data-id="${esc(p.id)}">Çıkar</button>
            </div>
        `).join("") : `
            <div class="mayar-empty">Henüz favori ürününüz yok.</div>
        `}
    `);
}

function makeCard(p, i) {
    let card = document.createElement("div");
    card.className = "showcase";

    let banner = document.createElement("div");
    banner.className = "showcase-banner";
    banner.style.cursor = "pointer";

    let im = document.createElement("img");
    im.className = "product-img default";
    im.alt = p.name;
    im.loading = i < 4 ? "eager" : "lazy";
    im.src = imgUrl(p.image);

    im.onerror = () => {
        im.onerror = null;
        im.src = "./assets/images/products/perfume.jpg";
    };

    banner.append(im);
    banner.onclick = () => details(p.id);

    let content = document.createElement("div");
    content.className = "showcase-content";

    let cat = document.createElement("a");
    cat.href = "#";
    cat.className = "showcase-category";
    cat.textContent = p.category;
    cat.onclick = e => e.preventDefault();

    let a = document.createElement("a");
    a.href = "#";
    a.onclick = e => {
        e.preventDefault();
        details(p.id);
    };

    let h = document.createElement("h3");
    h.className = "showcase-title";
    h.textContent = p.name;
    a.append(h);

    let price = document.createElement("div");
    price.className = "price-box";

    let pr = document.createElement("p");
    pr.className = "price";
    pr.textContent = money(p.price);
    price.append(pr);

    let actions = document.createElement("div");
    actions.className = "mayar-actions";

    actions.innerHTML = `
        <button class="mayar-add" data-do="add" data-id="${esc(p.id)}">
            Sepete ekle
        </button>
        <button class="mayar-fav ${favorites.includes(p.id) ? "active" : ""}"
            data-do="fav" data-id="${esc(p.id)}">
            ♡ Favori
        </button>
        <button class="mayar-view" data-do="details" data-id="${esc(p.id)}">
            İncele
        </button>
    `;

    content.append(cat, a, price, actions);
    card.append(banner, content);

    return card;
}

function bind() {
    document.addEventListener("click", e => {
        let b = e.target.closest("[data-do]");

        if (b) {
            e.preventDefault();

            let id = b.dataset.id;
            let act = b.dataset.do;

            if (act === "add") add(id);

            if (act === "fav") {
                fav(id);

                if (
                    $("#mayarLayer")?.classList.contains("open") &&
                    $("#mayarContent h2")?.textContent === "Favorilerim"
                ) showFav();
            }

            if (act === "details") details(id);

            if (act === "plus" || act === "minus") {
                let x = cart.find(x => x.id === id);

                if (x) {
                    x.qty += act === "plus" ? 1 : -1;

                    if (x.qty <= 0)
                        cart = cart.filter(x => x.id !== id);

                    save();
                    updateCounts();
                    showCart();
                }
            }

            if (act === "remove") {
                cart = cart.filter(x => x.id !== id);
                save();
                updateCounts();
                showCart();
            }

            return;
        }

        let h = e.target.closest("[data-mayar-action]");

        if (h) {
            if (h.dataset.mayarAction === "cart") showCart();
            if (h.dataset.mayarAction === "favorites") showFav();
        }
    });
}

async function start() {
    styles();
    bind();

    const grid = $(".product-grid");

    if (!grid || !window.supabase?.createClient) return;

    let title = grid.parentElement?.querySelector(":scope > .title");

    if (title)
        title.textContent = "MAYAR KOZMETIK Ürünleri";

    grid.innerHTML = `
        <p style="grid-column:1/-1;text-align:center;padding:30px">
            Ürünler yükleniyor...
        </p>
    `;

    let db = window.supabase.createClient(URL, KEY);

    try {
        let [c, p, i, b, pr] = await Promise.all([
            db.from("whatsapp_products").select("*"),
            db.from("perfumes").select("*"),
            db.from("perfume_intensities").select("*")
                .eq("active", true).order("sort_order"),
            db.from("perfume_bottles").select("*")
                .eq("active", true).eq("size_id", 2).order("sort_order"),
            db.from("perfume_prices").select("*").eq("size_id", 2)
        ]);

        for (let r of [c, p, i, b, pr]) {
            if (r.error) throw r.error;
        }

        let cosmetics = (c.data || [])
            .filter(x => x.active !== false)
            .map(x => ({
                id: "c-" + x.id,
                name: x.name_ar || x.name || "Ürün",
                image: x.img,
                category: x.category || "Kozmetik",
                price: x.price == null ? null : Number(x.price),
                description: x.description_ar || x.description || ""
            }));

        let ints = i.data || [];
        let bottles = b.data || [];
        let prices = pr.data || [];

        let di = ints[0];
        let dbottle = bottles[bottles.length - 1];

        let perfumes = (p.data || [])
            .filter(x => x.active !== false)
            .map(x => {
                let row = di && prices.find(y =>
                    String(y.perfume_id) === String(x.id) &&
                    String(y.intensity_id) === String(di.id)
                );

                return {
                    id: "p-" + x.id,
                    name: x.name || "Parfüm",
                    image: x.image_url,
                    category: "Parfüm",
                    price: row
                        ? Number(row.price || 0) + Number(dbottle?.price_diff || 0)
                        : null,
                    description: x.description_ar || x.description || ""
                };
            });

        items = [...cosmetics, ...perfumes];

        grid.innerHTML = "";

        if (!items.length) {
            grid.innerHTML = `
                <p style="grid-column:1/-1;text-align:center;padding:30px">
                    Henüz ürün bulunamadı.
                </p>
            `;
            return;
        }

        items.forEach((x, i) => grid.append(makeCard(x, i)));

        let search = $(".search-field");

        if (search) {
            search.addEventListener("input", () => {
                let q = search.value.trim().toLocaleLowerCase("tr-TR");

                [...grid.children].forEach((card, i) => {
                    card.hidden = !items[i].name
                        .toLocaleLowerCase("tr-TR").includes(q);
                });
            });
        }

        updateCounts();

    } catch (err) {
        console.error("MAYAR ürünleri yüklenemedi:", err);

        grid.innerHTML = `
            <p style="grid-column:1/-1;text-align:center;padding:30px">
                Ürünler şu anda yüklenemiyor.
                Lütfen daha sonra tekrar deneyin.
            </p>
        `;
    }
}

if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", start);
else
    start();

})();
