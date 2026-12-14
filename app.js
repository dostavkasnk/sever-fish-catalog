(()=>{
  const c = window.SITE_CONFIG || {};
  const $ = id => document.getElementById(id);
  let items = [];
  let chosen = "Все";

  function parse(text) {
    const lines = text.replace(/^\uFEFF/, "").trim().split(/\r?\n/);
    const delim = (lines[0] || "").includes("\t") ? "\t" : ",";
    if (!lines.length || !lines[0]) return [];
    const headers = lines[0].split(delim).map(x => x.trim().replace(/^\uFEFF/, "").toLowerCase());
    return lines.slice(1).map(line => {
      const values = line.split(delim).map(x => x.trim());
      return Object.fromEntries(headers.map((h, i) => [h, values[i] || ""]));
    }).filter(row => Object.values(row).some(Boolean));
  }

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, x => ({
      "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
    }[x]));
  }

  function icon(cat) {
    const s = (cat || "").toLowerCase();
    return s.includes("рыб") ? "🐟" : s.includes("мор") ? "🦐" :
      s.includes("овощ") ? "🥬" : s.includes("фрукт") ? "🍊" :
      s.includes("ягод") ? "🍓" : s.includes("полу") ? "🥟" : "✳";
  }

  function render() {
    const search = $("search");
    const products = $("products");
    const status = $("status");
    if (!products) return;

    const q = search ? search.value.toLowerCase() : "";
    const view = items.filter(x =>
      (chosen === "Все" || x.category === chosen) &&
      (`${x.name} ${x.category}`.toLowerCase().includes(q))
    );

    products.innerHTML = view.map(x => `
      <article class="card">
        <div class="photo">${x.image
          ? `<img src="${esc(x.image)}" alt="${esc(x.name)}" loading="lazy">`
          : icon(x.category)}</div>
        <div class="info">
          <div class="cat">${esc(x.category)}</div>
          <div class="name">${esc(x.name)}</div>
          <div class="weight">${esc(x.weight)}</div>
          <div class="price">${x.price
            ? esc(/₽|руб/i.test(x.price) ? x.price : x.price + " ₽")
            : "Цена уточняется"}</div>
        </div>
      </article>`).join("");

    if (status) status.textContent = `Найдено: ${view.length}`;
    document.querySelectorAll(".tab").forEach(b =>
      b.classList.toggle("active", b.textContent === chosen)
    );
  }

  async function init() {
    const status = $("status");
    try {
      if (!c.GOOGLE_SHEET_CSV_URL) throw new Error("Не задан адрес Google Таблицы");
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      let res;
      try {
        res = await fetch(c.GOOGLE_SHEET_CSV_URL, {
          cache: "no-store",
          signal: controller.signal
        });
      } finally {
        clearTimeout(timeout);
      }
      if (!res.ok) throw new Error(`Google Таблица ответила: ${res.status}`);
      const data = parse(await res.text());
      items = data
        .filter(x => x.name && !["нет", "0", "false"].includes((x.active || "").toLowerCase()))
        .map(x => ({
          category: x.category || "Другое",
          name: x.name,
          weight: x.weight || "",
          price: x.price || "",
          image: x.image || ""
        }));
      if (!items.length) throw new Error("В опубликованной таблице не найдены товары");
    } catch (e) {
      console.error("Ошибка загрузки каталога:", e);
      items = [];
      if (status) status.textContent =
        "Не удалось загрузить каталог. Проверьте подключение к интернету и доступность Google Таблицы, затем обновите страницу.";
      const tabs = $("tabs");
      if (tabs) tabs.innerHTML = "";
      const products = $("products");
      if (products) products.innerHTML = "";
      return;
    }

    const tabs = $("tabs");
    const cats = ["Все", ...new Set(items.map(x => x.category))];
    if (tabs) {
      tabs.innerHTML = cats.map(x =>
        `<button class="tab ${x === "Все" ? "active" : ""}">${esc(x)}</button>`
      ).join("");
      document.querySelectorAll(".tab").forEach(b => b.onclick = () => {
        chosen = b.textContent;
        render();
      });
    }
    const search = $("search");
    if (search) search.oninput = render;
    render();
  }

  // Контакты необязательны для работы каталога: отсутствие элемента
  // в новой вёрстке не должно останавливать init().
  const phoneText = $("phoneText");
  if (phoneText && c.PHONE_DISPLAY) phoneText.textContent = c.PHONE_DISPLAY;

  const phone = $("phone");
  if (phone && c.PHONE_LINK) phone.href = "tel:" + c.PHONE_LINK;

  const tg = $("tg");
  if (tg && c.TELEGRAM_URL) tg.href = c.TELEGRAM_URL;

  const wa = $("wa");
  if (wa && c.WHATSAPP_URL) wa.href = c.WHATSAPP_URL;

  init();
})();