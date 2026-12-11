
(() => {
  "use strict";

  const SUPABASE_URL = "https://mbzwxfyjqlfxdzadofbf.supabase.co";
  const SUPABASE_KEY = "sb_publishable_JmjCfGzzpAraLjHB0AaoHQ_xKfZI6lY";
  const B2_IMAGE_PROXY = "https://b2-image.usameismail70.workers.dev";

  const money = value => {
    const n = Number(value);
    return Number.isFinite(n) ? n.toLocaleString("tr-TR") + " ₺" : "";
  };

  function imageUrl(value) {
    if (value === null || value === undefined) return "";
    let raw = String(value).trim();
    if (!raw) return "";

    if ((raw.startsWith("{") && raw.endsWith("}")) || (raw.startsWith("[") && raw.endsWith("]"))) {
      try {
        const parsed = JSON.parse(raw);
        raw = typeof parsed === "string" ? parsed : (parsed.url || parsed.publicUrl || parsed.path || parsed.key || "");
      } catch (_) {}
      if (!raw) return "";
    }

    if (raw.startsWith("/api/b2-image") || raw.startsWith("api/b2-image")) {
      try {
        const parsed = new URL(raw, window.location.origin);
        const key = parsed.searchParams.get("key");
        if (key) return B2_IMAGE_PROXY + "?key=" + encodeURIComponent(key);
      } catch (_) {}
      return raw.startsWith("/") ? window.location.origin + raw : raw;
    }

    if (/^https?:\/\//i.test(raw)) {
      try {
        const parsed = new URL(raw);
        if (parsed.pathname === "/api/b2-image") {
          const key = parsed.searchParams.get("key");
          if (key) return B2_IMAGE_PROXY + "?key=" + encodeURIComponent(key);
        }
      } catch (_) {}
      return raw;
    }

    if (raw.startsWith("/")) return window.location.origin + raw;

    if (/^(admin|whatsapp|perfume)\//i.test(raw)) {
      return B2_IMAGE_PROXY + "?key=" + encodeURIComponent(raw);
    }

    return new URL(raw, window.location.href).href;
  }

  function makeCard(item, index = 0) {
    const card = document.createElement("div");
    card.className = "showcase";

    const banner = document.createElement("div");
    banner.className = "showcase-banner";

    const img = document.createElement("img");
    img.className = "product-img default";
    img.alt = item.name || "MAYAR KOZMETIK ürün görseli";

    // İlk 4 görseli öncelikli yükle.
    img.loading = index < 4 ? "eager" : "lazy";
    img.fetchPriority = index < 4 ? "high" : "auto";
    img.decoding = "async";

    img.width = 600;
    img.height = 600;
    img.sizes = "(max-width: 420px) 46vw, (max-width: 768px) 48vw, (max-width: 1100px) 30vw, 23vw";

    img.src = imageUrl(item.image);

    img.onerror = () => {
      img.onerror = null;
      img.src = "./assets/images/products/perfume.jpg";
      img.classList.add("image-fallback");
    };

    banner.appendChild(img);

    const content = document.createElement("div");
    content.className = "showcase-content";

    const category = document.createElement("a");
    category.href = "#";
    category.className = "showcase-category";
    category.textContent = item.category || "MAYAR KOZMETIK";

    const titleLink = document.createElement("a");
    titleLink.href = "#";

    const title = document.createElement("h3");
    title.className = "showcase-title";
    title.textContent = item.name || "Ürün";

    titleLink.appendChild(title);

    const priceBox = document.createElement("div");
    priceBox.className = "price-box";

    if (item.originalPrice && Number(item.originalPrice) > Number(item.price)) {
      const oldPrice = document.createElement("del");
      oldPrice.textContent = money(item.originalPrice);
      priceBox.appendChild(oldPrice);
    }

    const price = document.createElement("p");
    price.className = "price";
    price.textContent =
      item.price === null || item.price === undefined
        ? "Fiyat sorunuz"
        : money(item.price);

    priceBox.appendChild(price);

    content.append(category, titleLink, priceBox);
    card.append(banner, content);

    return card;
  }

  async function start() {
    const grid = document.querySelector(".product-grid");

    if (!grid || !window.supabase?.createClient) return;

    const heading = grid.parentElement?.querySelector(":scope > .title");

    if (heading) heading.textContent = "MAYAR KOZMETIK Ürünleri";

    grid.innerHTML =
      '<p style="grid-column:1/-1;text-align:center;padding:30px">Ürünler yükleniyor...</p>';

    const client = window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_KEY
    );

    try {
      const [
        productsRes,
        perfumesRes,
        intensityRes,
        bottlesRes,
        pricesRes
      ] = await Promise.all([
        client.from("whatsapp_products").select("*"),
        client.from("perfumes").select("*"),
        client.from("perfume_intensities")
          .select("*")
          .eq("active", true)
          .order("sort_order"),
        client.from("perfume_bottles")
          .select("*")
          .eq("active", true)
          .eq("size_id", 2)
          .order("sort_order"),
        client.from("perfume_prices")
          .select("*")
          .eq("size_id", 2)
      ]);

      for (const result of [
        productsRes,
        perfumesRes,
        intensityRes,
        bottlesRes,
        pricesRes
      ]) {
        if (result.error) throw result.error;
      }

      const cosmetics = (productsRes.data || [])
        .filter(p => p.active !== false)
        .map(p => ({
          name: p.name_ar || p.name || "Ürün",
          image: p.img,
          category: p.category || "Kozmetik",
          price: p.price,
          originalPrice: p.original_price
        }));

      const intensities = intensityRes.data || [];
      const bottles = bottlesRes.data || [];
      const prices = pricesRes.data || [];

      const defaultIntensity = intensities[0];
      const defaultBottle = bottles[bottles.length - 1];

      const perfumes = (perfumesRes.data || [])
        .filter(p => p.active !== false)
        .map(p => {
          const row = defaultIntensity && prices.find(x =>
            String(x.perfume_id) === String(p.id) &&
            String(x.intensity_id) === String(defaultIntensity.id)
          );

          return {
            name: p.name || "Parfüm",
            image: p.image_url,
            category: "Parfüm",
            price: row
              ? Number(row.price || 0) + Number(defaultBottle?.price_diff || 0)
              : null
          };
        });

      const allItems = [...cosmetics, ...perfumes];

      grid.innerHTML = "";

      if (!allItems.length) {
        grid.innerHTML =
          '<p style="grid-column:1/-1;text-align:center;padding:30px">Henüz görüntülenecek ürün bulunamadı.</p>';
        return;
      }

      allItems.forEach((item, index) => {
        grid.appendChild(makeCard(item, index));
      });

      const search = document.querySelector(".search-field");

      if (search) {
        search.addEventListener("input", () => {
          const q = search.value.trim().toLocaleLowerCase("tr-TR");

          [...grid.children].forEach((card, index) => {
            card.hidden = !allItems[index].name
              .toLocaleLowerCase("tr-TR")
              .includes(q);
          });
        });
      }

    } catch (error) {
      console.error("MAYAR ürünleri yüklenemedi:", error);

      grid.innerHTML =
        '<p style="grid-column:1/-1;text-align:center;padding:30px">Ürünler şu anda yüklenemiyor. Lütfen daha sonra tekrar deneyin.</p>';
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
