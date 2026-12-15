// ===== Нүүр хуудасны үйлдлүүд =====
const cart = new Cart();
let currentType = "all";
const $ = id => document.getElementById(id);
const store = new Store();
let products = [];
let lang = store.read("lang", "mn");

// ===== Дэлгэц =====
function showProducts() {
  const list = products.filter(p => p.matches(currentType, $("search").value.trim()));
  $("cards").innerHTML = list.map(p => `
    <div class="card">
      <img src="img/${esc(p.img)}.svg" alt="${esc(p.getName(lang))}">
      <h3>${esc(p.getName(lang))}</h3>
      <p class="desc">${esc(p.getDesc(lang))}</p>
      <p class="price">${money(p.price)}</p>
      <button data-add="${esc(p.id)}">${t("add")}</button>
    </div>`).join("") || `<p>${t("none")}</p>`;
}

function showCart() {
  $("cart").innerHTML = cart.items.map(i => `
    <li>
      <span class="item">${esc(i.product.getName(lang))}<br><small>${money(i.getSubtotal())}</small></span>
      <button data-id="${esc(i.product.id)}" data-step="-1" aria-label="−1">−</button>
      <b>${i.quantity}</b>
      <button data-id="${esc(i.product.id)}" data-step="1" aria-label="+1">+</button>
    </li>`).join("") || `<li>${t("errEmpty")}</li>`;
  $("total").textContent = money(cart.getTotal());
  $("count").textContent = cart.getCount();
  save();
}

// Энэ browser-оос өнөөдөр өгсөн захиалгууд
function showMyOrders() {
  const list = store.read("myOrders", []).filter(o => o.date === new Date().toDateString());
  $("myOrders").hidden = !list.length;
  $("myOrderList").innerHTML = list.map(o => `
    <li><b>#${esc(o.number)}</b> · ${esc(o.pickupTime)} · ${money(o.total)}<br><small>${o.items.map(i => {
      const p = products.find(x => x.id === i.id);
      return p ? `${esc(p.getName(lang))} × ${Number(i.quantity)}` : "";
    }).filter(Boolean).join(", ")}</small></li>`).join("");
}

// Сагсыг browser-т хадгалах
function save() {
  try {
    localStorage.setItem("cart", JSON.stringify(cart.items.map(i => [i.product.id, i.quantity])));
  } catch (e) {}
}
function load() {
  try {
    JSON.parse(localStorage.getItem("cart") || "[]").forEach(([id, q]) => {
      const p = products.find(x => x.id === id);
      if (p) cart.add(p, q);
    });
  } catch (e) {}
}

let toastTimer;
function toast(text) {
  $("toast").textContent = text;
  $("toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("show"), 1500);
}

function openDrawer(open) {
  $("drawer").classList.toggle("open", open);
  if (open) {
    $("orderForm").hidden = false;
    $("success").hidden = true;
  }
}

// ===== Үйлдлүүд =====
$("cards").addEventListener("click", e => {
  const product = products.find(p => p.id === e.target.dataset.add);
  if (!product) return;
  cart.add(product);
  showCart();
  toast(product.getName(lang) + " " + t("added"));
});

$("cart").addEventListener("click", e => {
  const product = products.find(p => p.id === e.target.dataset.id);
  if (!product) return;
  cart.add(product, Number(e.target.dataset.step));
  showCart();
});

document.querySelectorAll(".filters button").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelector(".filters .active").classList.remove("active");
    btn.classList.add("active");
    currentType = btn.dataset.type;
    showProducts();
  });
});

$("search").addEventListener("input", showProducts);
$("openCart").addEventListener("click", () => openDrawer(true));
$("closeCart").addEventListener("click", () => openDrawer(false));
document.addEventListener("keydown", e => { if (e.key === "Escape") openDrawer(false); });

$("orderForm").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.target;
  const order = new Order($("name").value, $("phone").value.trim(), $("time").value, cart.getTotal());
  const error = order.validate(cart.getCount());
  $("error").textContent = error ? t(error) : "";
  if (error) return;

  let saved;
  try {
    saved = await store.addOrder(order, cart.items.map(i => ({ id: i.product.id, name: i.product.name, quantity: i.quantity })));
  } catch (err) {
    $("error").textContent = t("errServer");
    return;
  }
  // Захиалагч дараа нь харах боломжтой байхаар хадгална
  store.write("myOrders", [{ number: saved.number, pickupTime: saved.pickupTime, total: saved.total,
    date: new Date().toDateString(),
    items: cart.items.map(i => ({ id: i.product.id, quantity: i.quantity })) }, ...store.read("myOrders", [])].slice(0, 5));
  showMyOrders();
  cart.clear();
  showCart();
  form.reset();
  form.hidden = true;
  $("success").hidden = false;
  $("success").innerHTML = `<h3>${t("order")} #${saved.number}</h3>
    <p>${esc(saved.pickupTime)} · ${money(saved.total)}</p>
    <p><small>${t("demo")}</small></p>`;
});

// ===== Хэл солих =====
const TEXT = {
  mn: { myOrders: "Миний захиалгууд", navMenu: "Цэс", navAbout: "Бидний тухай", navHours: "Цагийн хуваарь", cart: "Сагс", admin: "Админ",
    heroTitle: "Өдрөө нэг аяга кофегоор эхэл", heroText: "Шинэхэн шарсан кофе, гэрийн амттай цай, өглөө жигнэсэн амттан. Урьдчилж захиалаад дараалалгүй аваарай.",
    heroBtn: "Захиалах", menu: "Манай цэс", search: "Бүтээгдэхүүн хайх...", all: "Бүгд", coffee: "Кофе", tea: "Цай", food: "Амттан",
    about: "Бидний тухай", f1: "Шинэхэн үр", f1t: "Кофегоо долоо хоног бүр шарж бэлтгэнэ.", f2: "Тухтай орчин", f2t: "Үнэгүй Wi-Fi, залгуур бүхий ширээтэй.",
    f3: "Урьдчилсан захиалга", f3t: "Цагаа сонгоод бэлэн болсон үед нь ирж авна.", hours: "Цагийн хуваарь", week: "Даваа–Баасан: 08:00–21:00", weekend: "Бямба, Ням: 10:00–20:00",
    footer: "© 2026 Талын кофе", yourCart: "Таны сагс", close: "Хаах", total: "Нийт:", name: "Нэр", phone: "Утасны дугаар (8 оронтой)", time: "Өнөөдөр ирж авах цаг",
    confirm: "Захиалга баталгаажуулах", add: "Сагсанд нэмэх", added: "сагсанд нэмэгдлээ", none: "Илэрц олдсонгүй.", order: "Захиалга", demo: "Жишээ захиалга. Төлбөр авахгүй.",
    errEmpty: "Сагс хоосон байна.", errName: "Нэрээ оруулна уу.", errPhone: "Утасны дугаар 8 оронтой тоо байна.", errTime: "Ирж авах цагаа сонгоно уу.", errClosed: "Сонгосон цагт манайх хаалттай. Цагийн хуваарийг харна уу.", errServer: "Сервертэй холбогдож чадсангүй." },
  en: { myOrders: "My orders", navMenu: "Menu", navAbout: "About", navHours: "Hours", cart: "Cart", admin: "Admin",
    heroTitle: "Start your day with a cup of coffee", heroText: "Freshly roasted coffee, homestyle tea and morning pastries. Order ahead and skip the queue.",
    heroBtn: "Order now", menu: "Our menu", search: "Search products...", all: "All", coffee: "Coffee", tea: "Tea", food: "Sweets",
    about: "About us", f1: "Fresh beans", f1t: "We roast our coffee every week.", f2: "Cosy space", f2t: "Free Wi-Fi and tables with sockets.",
    f3: "Order ahead", f3t: "Pick a time and collect when it is ready.", hours: "Opening hours", week: "Mon–Fri: 08:00–21:00", weekend: "Sat, Sun: 10:00–20:00",
    footer: "A study project. Names and prices are fictional.", yourCart: "Your cart", close: "Close", total: "Total:", name: "Name", phone: "Phone number (8 digits)", time: "Pickup time today",
    confirm: "Confirm order", add: "Add to cart", added: "added to cart", none: "Nothing found.", order: "Order", demo: "Sample order. No payment is taken.",
    errEmpty: "Your cart is empty.", errName: "Please enter your name.", errPhone: "The phone number must be 8 digits.", errTime: "Please choose a pickup time.", errClosed: "We are closed at that time. Check the opening hours.", errServer: "Could not reach the server." }
};
const t = key => TEXT[lang][key];

function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach(el => el.textContent = t(el.dataset.i18n));
  $("search").placeholder = t("search");
  $("lang").textContent = lang === "mn" ? "EN" : "МН";
  $("error").textContent = "";
  showProducts();
  showCart();
  showMyOrders();
}
$("lang").addEventListener("click", () => {
  lang = lang === "mn" ? "en" : "mn";
  store.write("lang", lang);
  applyLang();
});

// ===== Эхлүүлэх =====
async function start() {
  products = await store.getProducts();
  load();
  applyLang();
}
start();
