// ===== Админ хуудас =====
const store = new Store();
let products = [];
const $ = id => document.getElementById(id);

function showProducts() {
  $("statProducts").textContent = products.length;
  $("rows").innerHTML = products.map((p, i) => `
    <tr>
      <td><input data-i="${i}" data-field="name" value="${esc(p.name)}" aria-label="Нэр"></td>
      <td><input data-i="${i}" data-field="nameEn" value="${esc(p.nameEn)}" aria-label="Англи нэр"></td>
      <td><input data-i="${i}" data-field="price" type="number" min="100" value="${p.price}" aria-label="Үнэ"></td>
      <td><button data-delete="${i}">Устгах</button></td>
    </tr>`).join("");
}

async function save(message) {
  try {
    await store.saveProducts(products);
    $("msg").textContent = message;
  } catch (e) {
    $("msg").textContent = "Хадгалж чадсангүй.";
  }
  showProducts();
}

// Нэр, үнэ засах
$("rows").addEventListener("change", e => {
  const { i, field } = e.target.dataset;
  const value = field === "price" ? Number(e.target.value) : e.target.value.trim();
  if (!value || (field === "price" && value < 100)) return showProducts();
  products[i][field] = value;
  save("Хадгаллаа.");
});

$("rows").addEventListener("click", e => {
  const i = e.target.dataset.delete;
  if (i === undefined) return;
  products.splice(Number(i), 1);
  save("Устгалаа.");
});

$("addForm").addEventListener("submit", e => {
  e.preventDefault();
  const type = $("newType").value;
  const img = { coffee: "americano", tea: "milktea", food: "croissant" }[type];
  const price = Number($("newPrice").value);
  const name = $("newName").value.trim(), nameEn = $("newNameEn").value.trim();
  if (!name || !nameEn) return;
  products.push(new Product("p" + Date.now(), name, nameEn, type, price, "", "", img));
  e.target.reset();
  save("Нэмлээ.");
});

function showLogin(message = "") {
  $("panel").hidden = true;
  $("logout").hidden = true;
  $("login").hidden = false;
  $("loginError").textContent = message;
}

// Нэвтэрсний дараа самбарыг харуулна
async function showPanel() {
  let orders;
  try { orders = await store.getOrders(); }
  catch (e) { store.setToken(""); return showLogin(); }
  $("login").hidden = true;
  $("panel").hidden = false;
  $("logout").hidden = false;
  showProducts();
  $("mode").textContent = store.server ? "Горим: сервер (өгөгдөл data хавтсанд хадгалагдана)" : "Горим: сервергүй туршилт (өгөгдөл зөвхөн энэ browser-т)";
  await showOrders(orders);
}

// Захиалсан бүтээгдэхүүнүүд: "Латте × 2"
function itemList(items = []) {
  return items.map(i => {
    const product = products.find(p => p.id === i.id);
    const name = i.name || (product ? product.name : "Устгасан бүтээгдэхүүн");
    return `${esc(name)} × ${Number(i.quantity)}`;
  }).join("<br>");
}

function showOrders(orders) {
  $("statOrders").textContent = orders.length;
  $("statIncome").textContent = money(orders.reduce((sum, o) => sum + o.total, 0));
  $("orders").innerHTML = [...orders].reverse().map(o => `
    <tr><td>#${o.number}</td><td>${esc(o.customerName)}</td><td>${esc(o.phone)}</td><td>${esc(o.pickupTime)}</td><td>${itemList(o.items)}</td><td>${money(o.total)}</td></tr>`
  ).join("") || '<tr><td colspan="6">Захиалга алга.</td></tr>';
}

// Шинэ захиалгыг 5 секунд тутам шалгана
setInterval(async () => {
  if ($("panel").hidden) return;
  try {
    const orders = await store.getOrders();
    if (!$("panel").hidden) showOrders(orders);
  } catch (e) {
    if (e.message === "401") { store.setToken(""); showLogin(); }
  }
}, 5000);

$("login").addEventListener("submit", async e => {
  e.preventDefault();
  const ok = await store.login($("password").value);
  $("password").value = "";
  if (!ok) return showLogin("Нууц үг буруу байна.");
  showPanel();
});

$("logout").addEventListener("click", () => {
  store.setToken("");
  showLogin();
});

async function start() {
  products = await store.getProducts();
  if (store.token) showPanel();
  else showLogin();
}
start();
