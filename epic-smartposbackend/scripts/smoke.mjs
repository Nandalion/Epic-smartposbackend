const auth = await fetch(
  "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key",
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "cashier@epicsnacks.local", password: "EpicCashier#2026", returnSecureToken: true }),
  }
);
const authBody = await auth.json();
if (!auth.ok) throw new Error(JSON.stringify(authBody));
const headers = { Authorization: `Bearer ${authBody.idToken}`, "Content-Type": "application/json" };

async function call(path, init) {
  const response = await fetch(`http://127.0.0.1:5000/api/v1${path}`, { ...init, headers: { ...headers, ...(init?.headers || {}) } });
  const body = await response.json();
  return { status: response.status, body };
}

const health = await fetch("http://127.0.0.1:5000/health").then((response) => response.json());
const products = await call("/products");
const created = await call("/bills", { method: "POST" });
const patched = await call(`/bills/${created.body.data.id}`, {
  method: "PATCH",
  body: JSON.stringify({
    version: created.body.data.version,
    orderType: "DINE_IN",
    items: [{ productId: "b1", quantity: 1, unitPrice: 1 }],
    discountMode: "amount",
    discountInput: 0,
    payments: [],
    kitchenNote: "no onion",
    printKot: true,
    tableLabel: "",
    customer: null,
    grandTotal: 1,
  }),
});
const shortPay = await call(`/bills/${created.body.data.id}/complete`, {
  method: "POST",
  body: JSON.stringify({ version: patched.body.data.version, payments: [{ method: "CASH", amount: 10 }] }),
});
const paid = await call(`/bills/${created.body.data.id}/complete`, {
  method: "POST",
  body: JSON.stringify({
    version: patched.body.data.version,
    payments: [
      { method: "CASH", amount: 50 },
      { method: "CARD", amount: 50 },
      { method: "UPI", amount: 49 },
    ],
  }),
});
if (!paid.body?.data) {
  console.log(JSON.stringify({ patched: patched.status, patchedBody: patched.body, shortPay: shortPay.status, shortBody: shortPay.body, paid: paid.status, paidBody: paid.body }, null, 2));
  process.exit(1);
}
const again = await call(`/bills/${created.body.data.id}/complete`, {
  method: "POST",
  body: JSON.stringify({ version: paid.body.data.version, payments: [{ method: "CASH", amount: 149 }] }),
});
const held = await call("/bills", { method: "POST" });
const withItem = await call(`/bills/${held.body.data.id}`, {
  method: "PATCH",
  body: JSON.stringify({
    version: held.body.data.version,
    orderType: "TAKEAWAY",
    items: [{ productId: "d1", quantity: 2 }],
    discountMode: "amount",
    discountInput: 0,
    payments: [],
    kitchenNote: "",
    printKot: false,
    tableLabel: "",
    customer: { name: "Ravi", mobile: "9876543210" },
  }),
});
const parked = await call(`/bills/${held.body.data.id}/hold`, {
  method: "POST",
  body: JSON.stringify({ version: withItem.body.data.version }),
});
const heldList = await call("/bills/held");
const restored = await call(`/bills/${held.body.data.id}/resume`, { method: "POST" });

console.log(JSON.stringify({
  health: health.data.firebase,
  productCount: products.body.data.length,
  firstProduct: products.body.data.find((product) => product.id === "b1")?.name,
  trustedPrice: patched.body.data.items[0]?.unitPrice,
  trustedTotal: patched.body.data.grandTotal,
  shortPay: shortPay.status,
  paidTotal: paid.body.data.grandTotal,
  paidStatus: paid.body.data.status,
  secondComplete: again.body.data.status,
  secondNumber: again.body.data.billNumber,
  heldStatus: parked.body.data.status,
  heldCount: heldList.body.data.length,
  restoredItems: restored.body.data.items.length,
  restoredCustomer: restored.body.data.customer?.name,
}, null, 2));
