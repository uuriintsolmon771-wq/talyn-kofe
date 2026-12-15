// ===== Node.js сервер. Ажиллуулах: node server.js =====
const http = require("http");
const fs = require("fs");
const crypto = require("crypto");
const path = require("path");
const { Order, DEFAULT_PRODUCTS } = require("./data.js");

// Админы нууц үг. Өөрчлөх: ADMIN_PASSWORD орчны хувьсагч
const PASSWORD = process.env.ADMIN_PASSWORD || "admin123";
const tokens = new Set(); // нэвтэрсэн админууд

const DATA = path.join(__dirname, "data");
fs.mkdirSync(DATA, { recursive: true });
const read = (name, fallback) => {
  try { return JSON.parse(fs.readFileSync(path.join(DATA, name), "utf8")); }
  catch (e) { return fallback; }
};
const write = (name, value) => fs.writeFileSync(path.join(DATA, name), JSON.stringify(value, null, 2));
const send = (res, code, value) => {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(value));
};

// Зөвхөн эдгээр файлыг browser-т өгнө
const PAGES = ["index.html", "admin.html", "style.css", "data.js", "script.js", "admin.js", "theme.js"];
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };

function handleApi(req, res, url, body) {
  const products = read("products.json", DEFAULT_PRODUCTS);
  if (url === "/api/products" && req.method === "GET") return send(res, 200, products);
  const isAdmin = tokens.has(req.headers.authorization);
  if (url === "/api/orders" && req.method === "GET") {
    if (!isAdmin) return send(res, 401, { error: "login required" });
    return send(res, 200, read("orders.json", []));
  }

  const input = JSON.parse(body);
  if (url === "/api/login" && req.method === "POST") {
    if (input.password !== PASSWORD) return send(res, 401, { error: "wrong password" });
    const token = crypto.randomBytes(24).toString("hex");
    tokens.add(token);
    return send(res, 200, { token });
  }
  if (url === "/api/products" && req.method === "PUT") {
    if (!isAdmin) return send(res, 401, { error: "login required" });
    const valid = Array.isArray(input) && input.every(p => p.id && p.name && p.price >= 100);
    if (!valid) return send(res, 400, { error: "bad products" });
    write("products.json", input);
    return send(res, 200, input);
  }
  if (url === "/api/orders" && req.method === "POST") {
    // Дүнг сервер дээр дахин бодно: browser-оос ирсэн дүнд итгэхгүй
    let total = 0, count = 0;
    const items = [];
    for (const item of input.items) {
      const product = products.find(p => p.id === item.id);
      if (!product || !Number.isInteger(item.quantity) || item.quantity < 1) return send(res, 400, { error: "bad item" });
      total += product.price * item.quantity;
      count += item.quantity;
      items.push({ id: product.id, name: product.name, quantity: item.quantity });
    }
    const order = new Order(String(input.customerName), String(input.phone), String(input.pickupTime), total);
    const error = order.validate(count);
    if (error) return send(res, 400, { error });
    write("orders.json", [...read("orders.json", []), { ...order, items }]);
    return send(res, 201, order);
  }
  send(res, 404, { error: "not found" });
}

http.createServer((req, res) => {
  const url = req.url.split("?")[0];
  if (url.startsWith("/api/")) {
    let body = "";
    req.on("data", chunk => { body += chunk; if (body.length > 100000) req.destroy(); });
    req.on("end", () => {
      try { handleApi(req, res, url, body); }
      catch (e) { send(res, 400, { error: "bad request" }); }
    });
    return;
  }
  const file = url === "/" ? "index.html" : url.slice(1);
  if (!PAGES.includes(file) && !/^img\/[a-z]+\.svg$/.test(file)) return send(res, 404, { error: "not found" });
  fs.readFile(path.join(__dirname, file), (err, content) => {
    if (err) return send(res, 404, { error: "not found" });
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] + "; charset=utf-8" });
    res.end(content);
  });
}).listen(process.env.PORT || 3000, "0.0.0.0", () => console.log("Сервер аслаа"));
