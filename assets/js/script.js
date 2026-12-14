async function renderFeaturedProduct() {
  const section = $("#mayarFeatured");
  if (!section || !db) return;

  try {
    const { data, error } = await db
      .from("store_settings")
      .select("value")
      .eq("key", "featured_product")
      .maybeSingle();

    if (error) throw error;

    const setting = data?.value || {};

    if (!setting.id || !["cosmetics", "perfumes"].includes(setting.type)) {
      section.hidden = true;
      return;
    }

    const product = getItem(
      (setting.type === "cosmetics" ? "c-" : "p-") +
      String(setting.id)
    );

    const image = product && imgUrl(product.image);

    if (!product || !image) {
      section.hidden = true;
      return;
    }

    $("#mayarFeaturedName").textContent = product.name;

    $("#mayarFeaturedDesc").textContent =
      product.description ||
      "منتج مختار بعناية من MAYAR KOZMETIK";

    $("#mayarFeaturedPrice").textContent = money(product.price);

    const photo = $("#mayarFeaturedImage");
    photo.src = image;
    photo.alt = product.name;

    photo.onerror = () => {
      section.hidden = true;
    };

    $("#mayarFeaturedAdd").onclick = () => add(product.id);

    section.hidden = false;

  } catch (error) {
    console.warn("MAYAR featured product:", error);
    section.hidden = true;
  }
}
