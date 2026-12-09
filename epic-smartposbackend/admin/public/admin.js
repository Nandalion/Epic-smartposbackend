const pages = [
  ["dashboard", "Dashboard"],
  ["products", "Products"],
  ["categories", "Categories"],
  ["inventory", "Inventory"],
  ["bills", "Bills"],
  ["payments", "Payments"],
  ["orders", "Orders"],
  ["customers", "Customers"],
];

const state = {
  token: sessionStorage.getItem("epic-admin-token") || "",
  user: null,
  page: "dashboard",
};

const dash = {
  mode: "day",
  date: "",
  week: "",
  month: "",
  focusDay: "",
};

const gate = document.querySelector("#gate");
const shell = document.querySelector("#shell");
const view = document.querySelector("#view");
const nav = document.querySelector("#nav");
const editor = document.querySelector("#editor");
const editorFields = document.querySelector("#editor-fields");
const editorError = document.querySelector("#editor-error");

function inr(value) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(value) || 0);
}

function when(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(date);
}

function el(tag, props, children) {
  const node = document.createElement(tag);
  Object.entries(props || {}).forEach(([key, value]) => {
    if (key === "className") node.className = value;
    else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2).toLowerCase(), value);
    else if (value !== undefined && value !== null) node.setAttribute(key, value);
  });
  (children || []).forEach((child) => node.append(child instanceof Node ? child : document.createTextNode(String(child))));
  return node;
}

function showError(node, message) {
  node.hidden = !message;
  node.textContent = message || "";
}

async function api(path, options) {
  const headers = { "Content-Type": "application/json", ...(options && options.headers) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const response = await fetch(`/api/v1${path}`, { ...options, headers });
  const body = await response.json().catch(() => null);
  if (response.status === 401 && path !== "/auth/login") {
    signOut();
    throw new Error(body?.message || "Sign in again.");
  }
  if (!response.ok || body?.success === false) throw new Error(body?.message || "The request failed.");
  return body;
}

function signOut() {
  state.token = "";
  state.user = null;
  sessionStorage.removeItem("epic-admin-token");
  shell.hidden = true;
  gate.hidden = false;
}

function enter(user) {
  state.user = user;
  gate.hidden = true;
  shell.hidden = false;
  document.querySelector("#who").textContent = `${user.name} · ${user.email || ""}`;
  renderNav();
  loadPage();
}

function renderNav() {
  nav.replaceChildren(...pages.map(([id, label]) => el("button", {
    type: "button",
    className: id === state.page ? "active" : "",
    onClick: () => {
      state.page = id;
      renderNav();
      loadPage();
    },
  }, [label])));
}

function setHeading(title, crumb) {
  document.querySelector("#title").textContent = title;
  document.querySelector("#crumb").textContent = crumb;
}

function table(headers, rows) {
  const head = el("tr", {}, headers.map((header) => el("th", { className: header.num ? "num" : "" }, [header.label])));
  const body = rows.length
    ? rows.map((cells) => el("tr", {}, cells.map((cell, index) => el("td", { className: headers[index].num ? "num" : "" }, [cell]))))
    : [el("tr", {}, [el("td", { colspan: String(headers.length), className: "empty" }, ["Nothing here yet."])])];
  return el("div", { className: "panel" }, [el("table", {}, [el("thead", {}, [head]), el("tbody", {}, body)])]);
}

function pill(text) {
  const value = String(text || "");
  const tone = value === "PAID" || value === "RECORDED" || value === "COMPLETED" || value === "Active" || value === "On sale" || value === "In stock" ? "ok" : "warn";
  return el("span", { className: `pill ${tone}` }, [value]);
}

function readImage(input) {
  const file = input.files && input.files[0];
  if (!file) return Promise.resolve(input.imageData || "");
  if (!file.type.startsWith("image/")) return Promise.reject(new Error("Choose an image file."));
  if (file.size > 400 * 1024) return Promise.reject(new Error("Use an image smaller than 400 KB."));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("That image could not be read."));
    reader.readAsDataURL(file);
  });
}

function openEditor(title, fields, onSave) {
  document.querySelector("#editor-title").textContent = title;
  showError(editorError, "");
  editorFields.replaceChildren(...fields.map((field) => {
    if (field.type === "checkbox") {
      const input = el("input", { type: "checkbox", id: field.name });
      input.checked = Boolean(field.value);
      return el("label", { className: "check" }, [input, field.label]);
    }
    if (field.type === "textarea") {
      const input = el("textarea", { id: field.name, rows: "3" });
      input.value = field.value || "";
      return el("label", {}, [field.label, input]);
    }
    if (field.type === "uses") {
      const box = el("div", { id: field.name, className: "uses" });
      box.uses = (field.value || []).map((use) => ({ ...use }));
      const units = [["pcs", "pcs"], ["g", "g"], ["kg", "kg"], ["ml", "ml"], ["l", "litre"]];
      const drawUses = () => {
        const lines = box.uses.map((use, index) => {
          const item = el("select", {}, (field.options || []).map((option) => el("option", { value: option.value }, [option.label])));
          item.value = use.inventoryId || "";
          item.addEventListener("change", () => { use.inventoryId = item.value; });
          const qty = el("input", { type: "number", min: "0", step: "any", value: String(use.quantity ?? 1) });
          qty.addEventListener("input", () => { use.quantity = Number(qty.value); });
          const unit = el("select", {}, units.map(([value, label]) => el("option", { value }, [label])));
          unit.value = use.unit || "pcs";
          unit.addEventListener("change", () => { use.unit = unit.value; });
          const remove = el("button", { type: "button", className: "ghost", onClick: () => { box.uses.splice(index, 1); drawUses(); } }, ["Remove"]);
          return el("div", { className: "use-line" }, [item, qty, unit, remove]);
        });
        const addUse = el("button", {
          type: "button",
          className: "ghost",
          onClick: () => {
            box.uses.push({ inventoryId: field.options[0]?.value || "", quantity: 1, unit: "pcs" });
            drawUses();
          },
        }, ["Add stock use"]);
        box.replaceChildren(...lines, addUse);
      };
      drawUses();
      return el("label", {}, [field.label, box]);
    }
    if (field.type === "file") {
      const input = el("input", { id: field.name, type: "file", accept: "image/*" });
      input.imageData = field.value || "";
      const preview = el("img", { className: "preview", alt: "" });
      if (field.value) preview.src = field.value;
      else preview.hidden = true;
      input.addEventListener("change", () => {
        const file = input.files && input.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          input.imageData = String(reader.result || "");
          preview.src = input.imageData;
          preview.hidden = !input.imageData;
        };
        reader.readAsDataURL(file);
      });
      return el("label", {}, [field.label, input, preview]);
    }
    const input = field.type === "select"
      ? el("select", { id: field.name }, field.options.map((option) => {
        const node = el("option", { value: option.value }, [option.label]);
        if (option.value === field.value) node.selected = true;
        return node;
      }))
      : el("input", { id: field.name, type: field.type || "text", value: field.value ?? "", required: field.required ? "true" : null });
    return el("label", {}, [field.label, input]);
  }));
  editor.returnValue = "";
  editor.showModal();
  editor.onsubmit = async (event) => {
    event.preventDefault();
    const save = document.querySelector("#editor-save");
    save.disabled = true;
    try {
      const data = {};
      for (const field of fields) {
        const input = document.getElementById(field.name);
        if (field.type === "checkbox") data[field.name] = input.checked;
        else if (field.type === "number") data[field.name] = Number(input.value);
        else if (field.type === "uses") {
          data.packagingUses = [...input.querySelectorAll(".use-line")].flatMap((line) => {
            const [item, qty, unit] = line.querySelectorAll("select, input");
            const inventoryId = item?.value || "";
            const quantity = Number(qty?.value);
            if (!inventoryId || !(quantity > 0)) return [];
            return [{ inventoryId, quantity, unit: unit?.value || "pcs" }];
          });
        }
        else if (field.type === "file") data[field.name] = await readImage(input);
        else data[field.name] = input.value;
      }
      await onSave(data);
      editor.close();
      loadPage();
    } catch (error) {
      showError(editorError, error.message);
    } finally {
      save.disabled = false;
    }
  };
}

document.querySelector("#editor-cancel").addEventListener("click", () => editor.close());
document.querySelector("#bill-close").addEventListener("click", () => document.querySelector("#bill-view").close());
document.querySelector("#sign-out").addEventListener("click", signOut);
document.querySelector("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = document.querySelector("#login-button");
  const error = document.querySelector("#login-error");
  button.disabled = true;
  showError(error, "");
  try {
    const signed = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: document.querySelector("#email").value.trim(),
        password: document.querySelector("#password").value,
      }),
    });
    state.token = signed.data.idToken;
    sessionStorage.setItem("epic-admin-token", state.token);
    const me = await api("/auth/me");
    if (me.data.role !== "admin") {
      signOut();
      showError(error, "This account is not an admin.");
      return;
    }
    document.querySelector("#password").value = "";
    enter(me.data);
  } catch (err) {
    signOut();
    showError(error, err.message);
  } finally {
    button.disabled = false;
  }
});

let inventoryTimer = 0;

function stopInventoryPoll() {
  if (!inventoryTimer) return;
  window.clearInterval(inventoryTimer);
  inventoryTimer = 0;
}

async function loadPage() {
  stopInventoryPoll();
  view.replaceChildren(el("p", { className: "empty" }, ["Loading…"]));
  try {
    if (state.page === "dashboard") await renderDashboard();
    if (state.page === "products") await renderProducts();
    if (state.page === "categories") await renderCategories();
    if (state.page === "inventory") await renderInventory();
    if (state.page === "bills") await renderBills();
    if (state.page === "payments") await renderPayments();
    if (state.page === "orders") await renderOrders();
    if (state.page === "customers") await renderCustomers();
  } catch (error) {
    view.replaceChildren(el("p", { className: "error" }, [error.message]));
  }
}

function kolkataToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

function shiftDate(iso, days) {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function weekOf(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekday = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - weekday);
  const weekYear = date.getUTCFullYear();
  const start = new Date(Date.UTC(weekYear, 0, 1));
  const week = Math.ceil(((date - start) / 86400000 + 1) / 7);
  return `${weekYear}-W${String(week).padStart(2, "0")}`;
}

function weekSpan(value) {
  const [year, week] = value.split("-W").map(Number);
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const weekday = jan4.getUTCDay() || 7;
  const monday = new Date(jan4);
  monday.setUTCDate(jan4.getUTCDate() - weekday + 1 + (week - 1) * 7);
  const from = monday.toISOString().slice(0, 10);
  const days = Array.from({ length: 7 }, (_, index) => shiftDate(from, index));
  return { from, to: days[6], days };
}

function monthSpan(month) {
  const [year, monthNumber] = month.split("-").map(Number);
  const last = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const days = Array.from({ length: last }, (_, index) => `${month}-${String(index + 1).padStart(2, "0")}`);
  return { from: days[0], to: days[days.length - 1], days };
}

function shortDay(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, day)));
}

function ensureDash() {
  const today = kolkataToday();
  if (!dash.date) dash.date = today;
  if (!dash.week) dash.week = weekOf(today);
  if (!dash.month) dash.month = today.slice(0, 7);
}

function dashSpan() {
  ensureDash();
  if (dash.mode === "week") return weekSpan(dash.week);
  if (dash.mode === "month") return monthSpan(dash.month);
  return { from: dash.date, to: dash.date, days: [dash.date] };
}

function sumRows(rows) {
  return rows.reduce((sum, row) => ({
    bills: sum.bills + Number(row.bills || 0),
    amount: sum.amount + Number(row.amount || 0),
    discount: sum.discount + Number(row.discount || 0),
    cash: sum.cash + Number(row.cash || 0),
    card: sum.card + Number(row.card || 0),
    upi: sum.upi + Number(row.upi || 0),
    cancelled: sum.cancelled + Number(row.cancelled || 0),
  }), { bills: 0, amount: 0, discount: 0, cash: 0, card: 0, upi: 0, cancelled: 0 });
}

function svgEl(name, attrs) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
  return node;
}

function salesChart(days, amounts, selected) {
  const svg = svgEl("svg", { viewBox: "0 0 640 230", width: "640", height: "230", class: "chart" });
  const max = Math.max(1, ...amounts);
  const gap = 640 / Math.max(days.length, 1);
  const barWidth = Math.max(6, Math.min(36, gap - 8));
  days.forEach((day, index) => {
    const height = Math.round((amounts[index] / max) * 160);
    const x = gap * index + (gap - barWidth) / 2;
    const y = 180 - height;
    const bar = svgEl("rect", {
      x, y, width: barWidth, height: Math.max(height, 2), rx: 4,
      fill: day === selected ? "#9a3412" : "#c2410c",
    });
    if (dash.mode !== "day") {
      bar.style.cursor = "pointer";
      bar.addEventListener("click", () => {
        dash.focusDay = dash.focusDay === day ? "" : day;
        renderDashboard();
      });
    }
    svg.append(bar);
    if (days.length <= 12 || index % 2 === 0) {
      const label = svgEl("text", { x: x + barWidth / 2, y: 200, "text-anchor": "middle", "font-size": 11, fill: "#78716c" });
      label.textContent = shortDay(day).replace(" ", "\n");
      label.textContent = shortDay(day);
      svg.append(label);
    }
  });
  return svg;
}

function topChart(products) {
  const rows = (products || []).slice(0, 6);
  const svg = svgEl("svg", { viewBox: "0 0 640 230", width: "640", height: "230", class: "chart" });
  if (!rows.length) {
    const label = svgEl("text", { x: 20, y: 40, "font-size": 14, fill: "#78716c" });
    label.textContent = "No product sales in this period.";
    svg.append(label);
    return svg;
  }
  const max = Math.max(1, ...rows.map((row) => Number(row.amount) || 0));
  rows.forEach((row, index) => {
    const y = 18 + index * 34;
    const width = Math.max(4, ((Number(row.amount) || 0) / max) * 360);
    const name = svgEl("text", { x: 0, y: y + 14, "font-size": 13, fill: "#1c1917" });
    name.textContent = String(row.name || "").slice(0, 22);
    const bar = svgEl("rect", { x: 180, y, width, height: 18, rx: 4, fill: "#c2410c" });
    const amount = svgEl("text", { x: 190 + width, y: y + 14, "font-size": 12, fill: "#78716c" });
    amount.textContent = inr(row.amount);
    svg.append(name, bar, amount);
  });
  return svg;
}

function pieChart(cash, card, upi) {
  const svg = svgEl("svg", { viewBox: "0 0 280 230", width: "280", height: "230", class: "chart" });
  const slices = [
    { label: "Cash", value: Number(cash) || 0, color: "#c2410c" },
    { label: "Card", value: Number(card) || 0, color: "#1c1917" },
    { label: "UPI", value: Number(upi) || 0, color: "#0f766e" },
  ];
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  if (!total) {
    const label = svgEl("text", { x: 20, y: 40, "font-size": 14, fill: "#78716c" });
    label.textContent = "No payments in this period.";
    svg.append(label);
    return svg;
  }
  let angle = -Math.PI / 2;
  slices.forEach((slice) => {
    if (!slice.value) return;
    const sweep = (slice.value / total) * Math.PI * 2;
    const start = angle;
    angle += sweep;
    const large = sweep > Math.PI ? 1 : 0;
    const x1 = 100 + Math.cos(start) * 70;
    const y1 = 100 + Math.sin(start) * 70;
    const x2 = 100 + Math.cos(angle) * 70;
    const y2 = 100 + Math.sin(angle) * 70;
    const path = svgEl("path", {
      d: `M 100 100 L ${x1} ${y1} A 70 70 0 ${large} 1 ${x2} ${y2} Z`,
      fill: slice.color,
    });
    svg.append(path);
  });
  slices.forEach((slice, index) => {
    const dot = svgEl("rect", { x: 190, y: 48 + index * 28, width: 12, height: 12, rx: 2, fill: slice.color });
    const label = svgEl("text", { x: 208, y: 59 + index * 28, "font-size": 12, fill: "#1c1917" });
    label.textContent = `${slice.label} ${inr(slice.value)}`;
    svg.append(dot, label);
  });
  return svg;
}

function chartCard(title, graphic) {
  return el("article", { className: "chart-card" }, [el("h3", {}, [title]), graphic]);
}

async function renderDashboard() {
  ensureDash();
  const span = dashSpan();
  const focused = dash.focusDay && span.days.includes(dash.focusDay) ? dash.focusDay : "";
  const from = focused || span.from;
  const to = focused || span.to;
  setHeading("Dashboard", focused ? shortDay(focused) : dash.mode === "day" ? shortDay(dash.date) : dash.mode === "week" ? `Week ${dash.week.slice(6)}` : dash.month);
  const [salesBody, productsBody, heldBody, billsBody] = await Promise.all([
    api(`/reports/sales?from=${span.from}&to=${span.to}`),
    api(`/reports/top-products?from=${from}&to=${to}`),
    api("/reports/dashboard"),
    api(`/bills?from=${from}&to=${to}`),
  ]);
  const periodBills = (billsBody.data || []).filter((bill) => bill.status === "PAID");
  const byDay = new Map((salesBody.data.days || []).map((row) => [row.day, row]));
  const visibleRows = span.days.filter((day) => !focused || day === focused).map((day) => byDay.get(day) || { day });
  const data = sumRows(visibleRows);
  const today = kolkataToday();
  const showHeld = from === today && to === today;
  const stats = [
    ["Bills", data.bills],
    ["Sales", inr(data.amount)],
    ["Cash", inr(data.cash)],
    ["Card", inr(data.card)],
    ["UPI", inr(data.upi)],
    ["Discount", inr(data.discount)],
    ["Cancelled", data.cancelled],
    ["Held", showHeld ? heldBody.data.heldBills : "—"],
  ].map(([label, value]) => el("article", { className: "stat" }, [el("span", {}, [label]), el("strong", {}, [value])]));

  const modes = [
    ["day", "Daily"],
    ["week", "Weekly"],
    ["month", "Monthly"],
  ].map(([id, label]) => el("button", {
    type: "button",
    className: dash.mode === id ? "choice active" : "choice",
    onClick: () => {
      dash.mode = id;
      dash.focusDay = "";
      renderDashboard();
    },
  }, [label]));

  const picker = el("input", {
    type: dash.mode === "week" ? "week" : dash.mode === "month" ? "month" : "date",
    value: dash.mode === "week" ? dash.week : dash.mode === "month" ? dash.month : dash.date,
  });
  picker.addEventListener("change", () => {
    if (dash.mode === "week") dash.week = picker.value || dash.week;
    else if (dash.mode === "month") dash.month = picker.value || dash.month;
    else dash.date = picker.value || dash.date;
    dash.focusDay = "";
    renderDashboard();
  });

  const dayPicks = dash.mode === "day" ? null : el("div", { className: "day-picks" }, [
    el("button", {
      type: "button",
      className: focused ? "choice" : "choice active",
      onClick: () => {
        dash.focusDay = "";
        renderDashboard();
      },
    }, [dash.mode === "week" ? "Whole week" : "Whole month"]),
    ...span.days.map((day) => el("button", {
      type: "button",
      className: focused === day ? "choice active" : "choice",
      onClick: () => {
        dash.focusDay = day;
        renderDashboard();
      },
    }, [shortDay(day)])),
  ]);

  const amounts = span.days.map((day) => Number(byDay.get(day)?.amount || 0));
  view.replaceChildren(
    el("div", { className: "periods" }, [...modes, picker]),
    ...(dayPicks ? [dayPicks] : []),
    el("div", { className: "stats" }, stats),
    el("div", { className: "charts" }, [
      chartCard(dash.mode === "day" ? "Sales" : "Sales by day", salesChart(span.days, amounts, focused)),
      chartCard("Payments", pieChart(data.cash, data.card, data.upi)),
    ]),
    chartCard("Top products", topChart(productsBody.data)),
    table(
      [{ label: "Bill" }, { label: "Items" }, { label: "Status" }, { label: "Total", num: true }, { label: "When" }],
      periodBills.map((bill) => [
        el("button", { type: "button", className: "link", onClick: () => showBill(bill.id) }, [bill.billNumber || bill.id]),
        (bill.items || []).map((item) => `${item.name} × ${item.quantity}`).join(", "),
        pill(bill.status),
        inr(bill.grandTotal),
        when(bill.completedAt || bill.createdAt),
      ])
    ),
    el("div", { className: "two" }, [
      table(
        [{ label: "Product" }, { label: "Qty", num: true }, { label: "Amount", num: true }],
        (productsBody.data || []).map((row) => [row.name, row.quantity, inr(row.amount)])
      ),
      table(
        [{ label: "Method" }, { label: "Amount", num: true }],
        [
          ["Cash", inr(data.cash)],
          ["Card", inr(data.card)],
          ["UPI", inr(data.upi)],
        ]
      ),
    ])
  );
}

async function categoryOptions() {
  const body = await api("/categories");
  return (body.data || []).map((category) => ({ value: category.id, label: category.name || category.id }));
}

async function packagingOptions() {
  const body = await api("/packaging");
  return [{ value: "", label: "No packaging" }, ...(body.data || []).map((item) => ({ value: item.id, label: item.name }))];
}

async function renderProducts() {
  setHeading("Products", "Menu");
  const [list, options, packaging] = await Promise.all([
    api("/products?limit=100&includeInactive=true"),
    categoryOptions(),
    packagingOptions(),
  ]);
  const search = el("input", { id: "product-search", type: "search", placeholder: "Search name" });
  const add = el("button", { type: "button", onClick: () => productEditor(null, options, packaging) }, ["Add product"]);
  const rows = list.data || [];
  view.replaceChildren(
    el("div", { className: "toolbar" }, [search, add]),
    productTable(rows, options, packaging)
  );
  search.addEventListener("input", () => {
    const query = search.value.trim().toLowerCase();
    const filtered = rows.filter((product) => product.name.toLowerCase().includes(query));
    view.lastChild.replaceWith(productTable(filtered, options, packaging));
  });
}

function productTable(rows, options, packaging) {
  return table(
    [{ label: "Name" }, { label: "Category" }, { label: "Price", num: true }, { label: "Parcel", num: true }, { label: "Stock used" }, { label: "Status" }, { label: "" }],
    rows.map((product) => [
      product.name,
      product.categoryName || product.categoryId,
      inr(product.price),
      inr(product.parcelCharge || 0),
      (product.packagingUses || []).map((use) => {
        const stock = packaging.find((option) => option.value === use.inventoryId);
        return `${stock?.label || use.inventoryId} × ${use.quantity}`;
      }).join(", ") || "—",
      pill(product.isActive ? (product.isAvailable ? "On sale" : "Hidden") : "Inactive"),
      el("div", { className: "row-actions" }, [
        el("button", { type: "button", className: "ghost", onClick: () => productEditor(product, options, packaging) }, ["Edit"]),
        product.isActive
          ? el("button", { type: "button", className: "danger", onClick: () => setProductActive(product, false) }, ["Deactivate"])
          : el("button", { type: "button", onClick: () => setProductActive(product, true) }, ["Activate"]),
        deleteButton(`Delete ${product.name}`, () => removeProduct(product)),
      ]),
    ])
  );
}

function productEditor(product, options, packaging) {
  openEditor(product ? "Edit product" : "New product", [
    { name: "name", label: "Product name", value: product?.name || "", required: true },
    { name: "categoryId", label: "Product category", type: "select", value: product?.categoryId || options[0]?.value || "", options },
    { name: "description", label: "Description", type: "textarea", value: product?.description || "" },
    { name: "price", label: "Price", type: "number", value: product?.price ?? 0, required: true },
    { name: "parcelCharge", label: "Parcel charge (₹)", type: "number", value: product?.parcelCharge ?? (/12\s*pc/i.test(product?.name || "") ? 10 : 5) },
    { name: "taxRate", label: "Tax (%)", type: "number", value: product?.taxRate ?? 0 },
    { name: "charges", label: "Charges (₹)", type: "number", value: product?.charges ?? 0 },
    { name: "discount", label: "Discount (₹)", type: "number", value: product?.discount ?? 0 },
    { name: "packagingUses", label: "Stock used for one sale", type: "uses", value: product?.packagingUses || [], options: packaging.filter((option) => option.value) },
    { name: "image", label: "Upload image", type: "file", value: product?.image || "" },
    { name: "sortOrder", label: "Sort order", type: "number", value: product?.sortOrder ?? 0 },
    { name: "isAvailable", label: "Available on the counter", type: "checkbox", value: product ? product.isAvailable : true },
    { name: "isActive", label: "Active", type: "checkbox", value: product ? product.isActive : true },
  ], (data) => {
    return api(product ? `/products/${product.id}` : "/products", {
      method: product ? "PATCH" : "POST",
      body: JSON.stringify(data),
    });
  });
}

async function setProductActive(product, active) {
  const verb = active ? "Activate" : "Deactivate";
  if (!window.confirm(`${verb} ${product.name}?`)) return;
  await api(`/products/${product.id}`, {
    method: "PATCH",
    body: JSON.stringify(active ? { isActive: true, isAvailable: true } : { isActive: false, isAvailable: false }),
  });
  loadPage();
}

async function removeProduct(product) {
  if (!window.confirm(`Delete ${product.name}? It will be removed from the menu.`)) return;
  await api(`/products/${product.id}`, { method: "DELETE" });
  loadPage();
}

function trashIcon() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("fill", "currentColor");
  path.setAttribute("d", "M9 3h6l1 2h5v2H3V5h5l1-2zm-1 6h2v10H8V9zm4 0h2v10h-2V9zm4 0h2v10h-2V9zM6 7h12l-1 14H7L6 7z");
  svg.append(path);
  return svg;
}

function deleteButton(label, onClick) {
  return el("button", { type: "button", className: "icon danger", title: "Delete", "aria-label": label, onClick }, [trashIcon()]);
}

async function renderCategories() {
  setHeading("Categories", "Menu");
  const body = await api("/categories");
  const add = el("button", { type: "button", onClick: () => categoryEditor(null) }, ["Add category"]);
  view.replaceChildren(
    el("div", { className: "toolbar" }, [add]),
    table(
      [{ label: "Name" }, { label: "Sort", num: true }, { label: "Status" }, { label: "" }],
      (body.data || []).map((category) => [
        category.name,
        category.sortOrder ?? 0,
        pill(category.isActive === false ? "Inactive" : "Active"),
        el("div", { className: "row-actions" }, [
          el("button", { type: "button", className: "ghost", onClick: () => categoryEditor(category) }, ["Edit"]),
          deleteButton(`Delete ${category.name}`, () => removeCategory(category)),
        ]),
      ])
    )
  );
}

async function removeCategory(category) {
  const listed = await api(`/products?limit=1&includeInactive=true&categoryId=${encodeURIComponent(category.id)}`);
  const count = Number(listed.meta?.total || 0);
  const extra = count ? ` ${count} product${count === 1 ? "" : "s"} in it will be removed too.` : "";
  if (!window.confirm(`Delete ${category.name}?${extra}`)) return;
  await api(`/categories/${category.id}`, { method: "DELETE" });
  loadPage();
}

function categoryEditor(category) {
  openEditor(category ? "Edit category" : "New category", [
    { name: "name", label: "Name", value: category?.name || "", required: true },
    { name: "sortOrder", label: "Sort order", type: "number", value: category?.sortOrder ?? 0 },
    { name: "isActive", label: "Active", type: "checkbox", value: category ? category.isActive !== false : true },
  ], (data) => api(category ? `/categories/${category.id}` : "/categories", {
    method: category ? "PATCH" : "POST",
    body: JSON.stringify(data),
  }));
}

function stockPill(row) {
  const node = pill(row.status);
  node.setAttribute("data-status", row.id);
  return node;
}

function stockFigure(id, value) {
  return el("span", { "data-stock": id }, [String(value)]);
}

function applyStock(row) {
  view.querySelectorAll(`[data-stock="${row.id}"]`).forEach((node) => {
    node.textContent = String(row.availableQty);
  });
  const status = view.querySelector(`[data-status="${row.id}"]`);
  if (status) status.replaceWith(stockPill(row));
}

async function changeStock(row, mode, input, note) {
  const quantity = Number(input.value);
  const valid = Number.isFinite(quantity) && (mode === "set" ? quantity >= 0 : quantity > 0);
  if (!valid) {
    note.textContent = mode === "set" ? "Enter the new stock." : "Enter how much to add.";
    return;
  }
  note.textContent = "";
  const buttons = input.parentElement ? input.parentElement.querySelectorAll("button") : [];
  buttons.forEach((button) => { button.disabled = true; });
  try {
    const saved = mode === "set"
      ? await api(`/packaging/${row.id}`, { method: "PATCH", body: JSON.stringify({ availableQty: quantity }) })
      : await api(`/packaging/${row.id}/add`, { method: "POST", body: JSON.stringify({ quantity, by: mode }) });
    applyStock(saved.data);
    input.value = "";
    const unit = saved.data.unit || "pcs";
    note.textContent = mode === "pack"
      ? `Added ${quantity} pack. ${saved.data.name} now has ${saved.data.availableQty} ${unit}.`
      : mode === "unit"
        ? `Added ${quantity} ${unit}. ${saved.data.name} now has ${saved.data.availableQty} ${unit}.`
        : `${saved.data.name} is now ${saved.data.availableQty} ${unit}.`;
  } catch (error) {
    note.textContent = error.message;
  } finally {
    buttons.forEach((button) => { button.disabled = false; });
  }
}

function inventoryEditor() {
  openEditor("New stock item", [
    { name: "name", label: "Item name", value: "", required: true },
    { name: "baseUnit", label: "Count stock in", type: "select", value: "g", options: [
      { value: "pcs", label: "Pieces" },
      { value: "g", label: "Grams" },
      { value: "ml", label: "Millilitres" },
    ] },
    { name: "packSize", label: "1 pack equals (in that unit)", type: "number", value: 1000 },
    { name: "packLabel", label: "Pack name, for example 1 litre", value: "" },
  ], (data) => api("/packaging", { method: "POST", body: JSON.stringify(data) }));
}

function drawInventory(rows) {
  const list = el("div", { className: "stock-list" }, rows.map((row) => {
    const unit = row.unit || "pcs";
    const input = el("input", { type: "number", min: "0", step: "any", placeholder: "Qty", "aria-label": `Quantity for ${row.name}` });
    const note = el("p", { "data-note": row.id }, [""]);
    const addPack = el("button", { type: "button", onClick: () => changeStock(row, "pack", input, note) }, ["Add pack"]);
    const addUnit = el("button", { type: "button", className: "ghost", onClick: () => changeStock(row, "unit", input, note) }, [`Add ${unit}`]);
    const edit = el("button", { type: "button", className: "ghost", onClick: () => changeStock(row, "set", input, note) }, ["Set stock"]);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        changeStock(row, "pack", input, note);
      }
    });
    const packText = row.baseUnit === "pcs" && Number(row.packSize) === 1
      ? ""
      : `1 pack = ${row.packLabel ? `${row.packLabel} · ` : ""}${row.packSize} ${unit}`;
    return el("article", { className: "stock-row" }, [
      el("div", {}, [
        el("strong", {}, [row.name]),
        el("p", {}, [stockFigure(row.id, row.availableQty), ` ${unit} available${packText ? ` · ${packText}` : ""}`]),
        note,
      ]),
      el("div", { className: "stock-add" }, [stockPill(row), input, addPack, addUnit, edit]),
    ]);
  }));
  const existing = view.querySelector(".stock-list");
  if (existing) existing.replaceWith(list);
  else view.append(list);
}

async function renderInventory() {
  setHeading("Inventory", "Stock");
  const add = el("button", { type: "button", onClick: () => inventoryEditor() }, ["Add item"]);
  view.replaceChildren(el("div", { className: "toolbar" }, [add]));
  const body = await api("/packaging");
  drawInventory(body.data || []);
  stopInventoryPoll();
  inventoryTimer = window.setInterval(async () => {
    if (state.page !== "inventory") {
      stopInventoryPoll();
      return;
    }
    try {
      const next = await api("/packaging");
      for (const row of next.data || []) applyStock(row);
    } catch {
      /* Keep the last quantities if a refresh fails. */
    }
  }, 3000);
}

async function renderBills() {
  setHeading("Bills", "Sales");
  const from = el("input", { type: "date" });
  const to = el("input", { type: "date" });
  const apply = el("button", { type: "button", onClick: () => drawBills(from.value, to.value) }, ["Show"]);
  view.replaceChildren(el("div", { className: "toolbar" }, [
    el("label", {}, ["From", from]),
    el("label", {}, ["To", to]),
    apply,
  ]));
  await drawBills("", "");
}

async function drawBills(from, to) {
  const params = new URLSearchParams({ status: "PAID" });
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  const body = await api(`/bills?${params.toString()}`);
  const existing = view.querySelector(".panel");
  const next = table(
    [{ label: "Bill" }, { label: "Status" }, { label: "Type" }, { label: "Total", num: true }, { label: "When" }],
    (body.data || []).map((bill) => [
      el("button", { type: "button", className: "link", onClick: () => showBill(bill.id) }, [bill.billNumber || bill.id]),
      pill(bill.status),
      bill.orderType || "",
      inr(bill.grandTotal),
      when(bill.createdAt),
    ])
  );
  if (existing) existing.replaceWith(next);
  else view.append(next);
}

function billMoney(label, amount, grand) {
  return el("div", { className: grand ? "bill-total grand" : "bill-total" }, [el("span", {}, [label]), el("span", {}, [inr(amount)])]);
}

async function showBill(id) {
  const sheet = document.querySelector("#bill-sheet");
  const dialog = document.querySelector("#bill-view");
  sheet.replaceChildren(el("p", {}, ["Loading…"]));
  dialog.showModal();
  try {
    const body = await api(`/bills/${id}`);
    const bill = body.data || {};
    const items = Array.isArray(bill.items) ? bill.items : [];
    const payments = Array.isArray(bill.payments) ? bill.payments : [];
    const customer = bill.customer ? [bill.customer.name, bill.customer.mobile].filter(Boolean).join(" · ") : "";
    const rows = items.length
      ? items.map((item) => el("tr", {}, [
        el("td", {}, [`${item.quantity} × ${item.name}`]),
        el("td", { className: "num" }, [inr(item.total)]),
      ]))
      : [el("tr", {}, [el("td", { colspan: "2", className: "empty" }, ["No items on this bill."])])];
    const lines = [
      ["Subtotal", bill.subtotal],
      ["Parcel", bill.parcelCharge],
      ["Discount", bill.discount],
      ["Charges", bill.extraCharge],
      ["Tax", bill.taxAmount],
    ].filter(([, amount]) => Number(amount) > 0);
    sheet.replaceChildren(
      el("div", { className: "bill-head" }, [
        el("div", {}, [
          el("p", { className: "crumb" }, ["Bill"]),
          el("h3", {}, [bill.billNumber || id]),
        ]),
        pill(bill.status || ""),
      ]),
      el("p", { className: "bill-meta" }, [[bill.orderType, bill.tableLabel, customer, when(bill.createdAt)].filter(Boolean).join(" · ")]),
      el("table", { className: "bill-lines" }, [el("tbody", {}, rows)]),
      ...lines.map(([label, amount]) => billMoney(label, amount)),
      billMoney("Total", bill.grandTotal, true),
      ...(payments.length ? [el("p", { className: "crumb" }, ["Payments"]), ...payments.map((payment) => billMoney(payment.method, payment.amount))] : []),
      ...(bill.kitchenNote ? [el("p", { className: "bill-meta" }, [`Kitchen note: ${bill.kitchenNote}`])] : [])
    );
  } catch (error) {
    sheet.replaceChildren(el("p", { className: "error" }, [error.message]));
  }
}

async function renderPayments() {
  setHeading("Payments", "Tenders");
  const body = await api("/payments");
  view.replaceChildren(table(
    [{ label: "Bill" }, { label: "Method" }, { label: "Amount", num: true }, { label: "Status" }, { label: "When" }],
    (body.data || []).map((payment) => [payment.billNumber || payment.billId, payment.method, inr(payment.amount), pill(payment.status), when(payment.createdAt)])
  ));
}

async function renderOrders() {
  setHeading("Orders", "Kitchen copies");
  const body = await api("/orders");
  view.replaceChildren(table(
    [{ label: "Bill" }, { label: "Status" }, { label: "Type" }, { label: "Items", num: true }, { label: "Completed" }],
    (body.data || []).map((order) => [order.billNumber || order.id, pill(order.status), order.orderType || "", Array.isArray(order.items) ? order.items.length : 0, when(order.completedAt)])
  ));
}

async function renderCustomers() {
  setHeading("Customers", "Counter records");
  const search = el("input", { id: "customer-search", type: "search", placeholder: "Name or mobile" });
  const add = el("button", { type: "button", onClick: () => customerEditor(null) }, ["Add customer"]);
  const find = el("button", { type: "button", className: "ghost", onClick: () => drawCustomers(search.value) }, ["Search"]);
  view.replaceChildren(el("div", { className: "toolbar" }, [search, find, add]));
  await drawCustomers("");
}

async function drawCustomers(search) {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  const body = await api(`/customers?${params.toString()}`);
  const existing = view.querySelector(".panel");
  const next = table(
    [{ label: "Name" }, { label: "Mobile" }, { label: "Orders", num: true }, { label: "Spent", num: true }, { label: "" }],
    (body.data || []).map((customer) => [
      customer.name || "",
      customer.mobile || customer.id,
      customer.totalOrders ?? 0,
      inr(customer.totalSpent),
      el("button", { type: "button", className: "ghost", onClick: () => customerEditor(customer) }, ["Edit"]),
    ])
  );
  if (existing) existing.replaceWith(next);
  else view.append(next);
}

function customerEditor(customer) {
  const fields = [{ name: "name", label: "Name", value: customer?.name || "", required: true }];
  if (!customer) fields.push({ name: "mobile", label: "10-digit mobile", value: "", required: true });
  openEditor(customer ? `Edit ${customer.mobile || customer.id}` : "New customer", fields, (data) => api(customer ? `/customers/${customer.id}` : "/customers", {
    method: customer ? "PATCH" : "POST",
    body: JSON.stringify(customer ? { name: data.name } : data),
  }));
}

async function boot() {
  pages.forEach(([id, label]) => nav.append(el("button", { type: "button" }, [label])));
  if (!state.token) return;
  try {
    const me = await api("/auth/me");
    if (me.data.role !== "admin") {
      signOut();
      return;
    }
    enter(me.data);
  } catch {
    signOut();
  }
}

boot();
