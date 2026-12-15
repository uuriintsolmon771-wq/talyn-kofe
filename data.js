// ===== Классууд ба өгөгдөл (browser болон сервер хоёулаа ашиглана) =====
class Product {
  constructor(id, name, nameEn, type, price, desc, descEn, img) {
    Object.assign(this, { id, name, nameEn, type, price, desc, descEn, img });
  }
  getName(lang) { return lang === "en" ? this.nameEn : this.name; }
  getDesc(lang) { return lang === "en" ? this.descEn : this.desc; }
  matches(type, keyword) {
    const text = (this.name + " " + this.nameEn).toLowerCase();
    return (type === "all" || this.type === type) && text.includes(keyword.toLowerCase());
  }
}

class CartItem {
  constructor(product, quantity) {
    this.product = product;
    this.quantity = quantity;
  }
  getSubtotal() {
    return this.product.price * this.quantity;
  }
}

class Cart {
  constructor() {
    this.items = [];
  }
  add(product, amount = 1) {
    const item = this.items.find(i => i.product.id === product.id);
    if (item) item.quantity += amount;
    else this.items.push(new CartItem(product, amount));
    // тоо 0 болвол сагснаас хасна
    this.items = this.items.filter(i => i.quantity > 0);
  }
  getTotal() {
    return this.items.reduce((sum, i) => sum + i.getSubtotal(), 0);
  }
  getCount() {
    return this.items.reduce((sum, i) => sum + i.quantity, 0);
  }
  clear() {
    this.items = [];
  }
}

// Ажлын цаг: 0 = Ням, 6 = Бямба
function isOpen(time, day) {
  const weekend = day === 0 || day === 6;
  const open = weekend ? "10:00" : "08:00";
  const close = weekend ? "20:00" : "21:00";
  return time >= open && time <= close;
}

class Order {
  constructor(customerName, phone, pickupTime, total) {
    this.number = Math.floor(1000 + Math.random() * 9000);
    Object.assign(this, { customerName, phone, pickupTime, total });
  }
  // Алдаатай бол алдааны түлхүүр, зөв бол хоосон мөр буцаана
  validate(itemCount, day = new Date().getDay()) {
    if (itemCount === 0) return "errEmpty";
    if (this.customerName.trim().length < 2) return "errName";
    if (!/^\d{8}$/.test(this.phone)) return "errPhone";
    if (!this.pickupTime) return "errTime";
    if (!isOpen(this.pickupTime, day)) return "errClosed";
    return "";
  }
}

const DEFAULT_PRODUCTS = [
  ["americano", "Американо", "Americano", "coffee", 7000, "Хар, цэвэр амттай", "Black and clean", "americano"],
  ["latte", "Латте", "Latte", "coffee", 9500, "Зөөлөн сүүтэй", "Smooth and milky", "latte"],
  ["milktea", "Сүүтэй цай", "Mongolian milk tea", "tea", 4000, "Давстай, гэрийн амт", "Salted, homestyle", "milktea"],
  ["seabuckthorn", "Чацарганатай цай", "Sea buckthorn tea", "tea", 6500, "Зөгийн балтай", "With honey", "seabuckthorn"],
  ["croissant", "Круассан", "Croissant", "food", 8000, "Өглөө жигнэсэн", "Baked this morning", "croissant"],
  ["cake", "Бялуу", "Cake", "food", 11000, "Үхрийн нүдтэй", "With blackcurrant", "cake"]
].map(row => new Product(...row));

// Өгөгдөл хадгалах: сервер ажиллаж байвал сервер, үгүй бол browser
class Store {
  constructor() {
    this.server = false;
    try { this.token = sessionStorage.getItem("token") || ""; } catch (e) { this.token = ""; }
  }
  setToken(token) {
    this.token = token;
    try { sessionStorage.setItem("token", token); } catch (e) {}
  }
  // Сервертэй бол нууц үгийг сервер шалгана. Сервергүй горим зөвхөн үзүүлэх зориулалттай.
  async login(password) {
    if (this.server) {
      try { this.setToken((await this.request("api/login", "POST", { password })).token); }
      catch (e) { return false; }
      return true;
    }
    if (password !== "admin123") return false;
    this.setToken("local");
    return true;
  }
  read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
  }
  write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
  async request(url, method, body) {
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json", "Authorization": this.token }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(res.status);
    return res.json();
  }
  async getProducts() {
    let list;
    try {
      list = await this.request("api/products", "GET");
      this.server = true;
    } catch (e) {
      list = this.read("products", DEFAULT_PRODUCTS);
    }
    return list.map(p => Object.assign(new Product(), p));
  }
  async saveProducts(list) {
    if (this.server) await this.request("api/products", "PUT", list);
    else this.write("products", list);
  }
  async addOrder(order, items) {
    if (this.server) return this.request("api/orders", "POST", { ...order, items });
    this.write("orders", [...this.read("orders", []), { ...order, items }]);
    return order;
  }
  async getOrders() {
    return this.server ? this.request("api/orders", "GET") : this.read("orders", []);
  }
}

// Хэрэглэгчийн бичсэн текстийг HTML болгохгүйгээр харуулах
const esc = text => String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const money = n => n.toLocaleString("en-US") + "₮";

if (typeof module !== "undefined") module.exports = { Order, DEFAULT_PRODUCTS };
