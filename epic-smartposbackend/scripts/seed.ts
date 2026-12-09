import { Timestamp } from "firebase-admin/firestore";
import { auth, db } from "../src/config/firebase";

const menu: { category: string; items: { name: string; price: number; description?: string; parcelCharge?: number }[] }[] = [
  {
    category: "Momos",
    items: [
      { name: "Veg Momos", price: 89 },
      { name: "Paneer Momos", price: 99 },
      { name: "Corn Momos", price: 99 },
      { name: "Chicken Momos", price: 109 },
      { name: "Crispy Veg / Chicken Momos", price: 199 },
      { name: "Afghani Momos Veg / Chicken", price: 149 },
      { name: "Peri Peri Momos Veg/Chicken", price: 149 },
      { name: "Momos Loaded Fries", price: 249 },
      { name: "Momos Burger Veg / Chicken", price: 199 },
      { name: "Devil Hot & Spicy Momos", price: 149 },
    ],
  },
  {
    category: "Combo",
    items: [
      {
        name: "Combo Family Dinner To Go",
        price: 849,
        description: "10 Pc Epic Fried Chicken, 1ltr coke, French fries, 3 buns, dips",
      },
    ],
  },
  {
    category: "Burgers",
    items: [
      { name: "Classy Veg Burger", price: 80 },
      { name: "Chicken Burger", price: 100 },
      { name: "Classy Crispy Chicken Burger", price: 120 },
      { name: "Tangy Spicy Crispy Burger", price: 140 },
      { name: "Classy Special Burger", price: 199, description: "Double crispy chicken" },
    ],
  },
  {
    category: "Mini Bucket",
    items: [
      { name: "6 Pc Fried Chicken", price: 199, description: "50gm per piece" },
      { name: "12 Pc Fried Chicken", price: 349, description: "50gm per piece" },
    ],
  },
  {
    category: "Quesadillas",
    items: [
      { name: "Veg Cheese Quesadilla", price: 149 },
      { name: "Paneer Cheese Quesadilla", price: 159 },
      { name: "Corn Cheese Quesadilla", price: 159 },
      { name: "Peri Peri Chicken Quesadilla", price: 199 },
      { name: "Tandoori Chicken Quesadilla", price: 199 },
    ],
  },
  {
    category: "Panini",
    items: [
      { name: "Veg Panini", price: 159 },
      { name: "Corn Panini", price: 159 },
      { name: "Paneer Panini", price: 159 },
      { name: "Chicken Panini", price: 179 },
    ],
  },
  {
    category: "Jumbo Rolls",
    items: [
      { name: "Veg Jumbo Roll", price: 149 },
      { name: "Chicken Jumbo Roll", price: 159 },
      { name: "Chicken Cheese Jumbo Roll", price: 179 },
      { name: "Spicy Hot Chicken Roll", price: 179 },
      { name: "Double Chicken Spl Roll", price: 199 },
      { name: "Nashville Jumbo Roll", price: 179 },
      { name: "Korean Jumbo Roll", price: 179 },
    ],
  },
  {
    category: "Loaded Fries",
    items: [
      { name: "Veg Loaded Fries", price: 149 },
      { name: "Chicken Loaded Fries", price: 159 },
      { name: "Nashville Loaded Fries", price: 169 },
      { name: "Korean Loaded Fries", price: 169 },
      { name: "Double Cheese Loaded", price: 199 },
    ],
  },
  {
    category: "Sandwich",
    items: [
      { name: "Veg Sandwich", price: 70 },
      { name: "Paneer Sandwich", price: 80 },
      { name: "Cheese Corn", price: 80 },
      { name: "Chicken Sandwich", price: 90 },
      { name: "Double Cheese Chicken", price: 130 },
      { name: "Club Jumbo Chicken", price: 199 },
    ],
  },
  {
    category: "Mojito",
    items: [
      { name: "Blue Island", price: 80 },
      { name: "Mint Lime", price: 80 },
      { name: "Orange Mojito", price: 70 },
      { name: "Strawberry", price: 70 },
      { name: "Black Currant", price: 70 },
      { name: "Mango", price: 70 },
    ],
  },
  {
    category: "Milkshake",
    items: [
      { name: "Chocolate", price: 80 },
      { name: "Strawberry", price: 80 },
      { name: "Oreo", price: 90 },
      { name: "Lotus Biscoff Milkshake", price: 150 },
      { name: "Black Currant", price: 90 },
      { name: "Mango", price: 80 },
      { name: "Kitkat Milkshake", price: 90 },
      { name: "Penut Chiki Milk Shake", price: 120 },
    ],
  },
  {
    category: "Burger Epic Special",
    items: [
      { name: "No Bun Burger", price: 249 },
      { name: "Death by Cheese Chicken Burger", price: 299 },
      { name: "Double Zinger Patty Burger", price: 299 },
      { name: "Grilled Smash Chicken Burger", price: 250 },
      { name: "Nashville Chicken Burger Spl", price: 299 },
      { name: "Korean Burger", price: 299 },
    ],
  },
  {
    category: "Classy Fried Chicken",
    items: [
      { name: "1 Pc Classy Crispy Chicken", price: 75 },
      { name: "2 Pc Classy Crispy Chicken", price: 140 },
      { name: "4 Pc Classy Crispy Chicken", price: 272 },
      { name: "Wings 4 Pc", price: 140 },
      { name: "Strips 4 Pc", price: 160 },
      { name: "Popcorn Regular", price: 100 },
      { name: "Popcorn Medium", price: 150 },
      { name: "Popcorn Large", price: 200 },
    ],
  },
  {
    category: "Bucket Combo",
    items: [
      { name: "Combo 1", price: 265, parcelCharge: 5, description: "Classic Chicken 2Pcs, Wings 2Pcs, Strips 2Pcs" },
      { name: "Combo 2", price: 259, parcelCharge: 5, description: "Wings 4Pcs, Strips 2Pcs, Popcorn Regular" },
      { name: "Combo 3", price: 369, parcelCharge: 10, description: "Leg 4Pcs, Popcorn Regular" },
      { name: "Combo 4", price: 389, parcelCharge: 10, description: "Leg 5Pcs, Peri Peri Combo" },
      { name: "Combo 5", price: 399, parcelCharge: 10, description: "Strips 10Pcs, Peri Peri Combo" },
      { name: "Combo 6", price: 549, parcelCharge: 10, description: "Crispy Chicken 8 Pcs" },
      { name: "Combo 7", price: 549, parcelCharge: 10, description: "Crispy Chicken 4 Pcs, Wings 6 Pcs, Strips 2 Pcs, Pepsi 500 ml, Mayonnaise 2 Cups" },
    ],
  },
  {
    category: "Pizza",
    items: [
      { name: "Exotic Veg Pizza", price: 120 },
      { name: "Margherita Pizza", price: 120 },
      { name: "Paneer Pizza", price: 130 },
      { name: "Corn Pizza", price: 130 },
      { name: "Chicken Pizza", price: 160 },
      { name: "Classy Crispy Chicken Pizza", price: 180 },
    ],
  },
  {
    category: "French Fries",
    items: [
      { name: "Classic Fries Salt", price: 75 },
      { name: "Peri Peri Fries", price: 85 },
      { name: "Masala Fries", price: 95 },
      { name: "Cheesy Fries", price: 120 },
    ],
  },
  {
    category: "Drinks",
    items: [
      { name: "Drink 10", price: 10 },
      { name: "Drink 20", price: 20 },
      { name: "Drink 30", price: 30 },
    ],
  },
];

function slug(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const previousCategories = [
  "Classy Crispy Chicken",
  "Pizza",
  "Sandwiches",
  "Mini Buckets",
  "Bucket Combo",
  "Wings",
  "Strips",
  "French Fries",
  "Drinks",
  "Milkshakes",
  "Popcorns",
];

const previousProducts = [
  { id: "b1", name: "Epic Crispy Burger", price: 149, categoryId: "burgers", category: "Burgers" },
  { id: "b2", name: "Double Cheese Burger", price: 199, categoryId: "burgers", category: "Burgers" },
  { id: "b3", name: "Spicy Zinger Burger", price: 179, categoryId: "burgers", category: "Burgers" },
  { id: "p1", name: "Margherita Pizza", price: 249, categoryId: "pizza", category: "Pizza" },
  { id: "p2", name: "Peri Peri Pizza", price: 299, categoryId: "pizza", category: "Pizza" },
  { id: "d1", name: "Cold Coffee", price: 99, categoryId: "drinks", category: "Drinks" },
];

const categories = [
  ...menu.map((group) => ({ id: slug(group.category), name: group.category })),
  ...previousCategories.map((name) => ({ id: slug(name), name })),
];
const products: { id: string; name: string; price: number; categoryId: string; category: string; description?: string; parcelCharge?: number }[] = [
  ...menu.flatMap((group) =>
    group.items.map((item) => ({
      id: `${slug(group.category)}-${slug(item.name)}`,
      ...item,
      categoryId: slug(group.category),
      category: group.category,
    }))
  ),
  ...previousProducts,
];

async function staff(email: string, password: string, role: "admin" | "cashier", name: string, username = email) {
  let user;
  try {
    user = await auth().getUserByEmail(email);
  } catch {
    user = await auth().createUser({ email, password, displayName: name });
  }
  await auth().updateUser(user.uid, { password, displayName: name });
  await auth().setCustomUserClaims(user.uid, { role });
  await db().collection("users").doc(user.uid).set({
    name,
    email,
    username,
    role,
    disabled: false,
    nextTab: 1,
  }, { merge: true });
}

const packagingItems = [
  { id: "burger-box", name: "Burger Box", baseUnit: "pcs", packSize: 1, packLabel: "1 pc", lowStockAt: 10 },
  { id: "loaded-box", name: "Loaded Box", baseUnit: "pcs", packSize: 1, packLabel: "1 pc", lowStockAt: 10 },
  { id: "mini-burger-box", name: "Mini Burger Box", baseUnit: "pcs", packSize: 1, packLabel: "1 pc", lowStockAt: 10 },
  { id: "bucket", name: "Bucket", baseUnit: "pcs", packSize: 1, packLabel: "1 pc", lowStockAt: 10 },
  { id: "korean-sauce", name: "Korean Sauce", baseUnit: "g", packSize: 1000, packLabel: "1 litre", lowStockAt: 100 },
];

function defaultPackaging(name: string, categoryId: string) {
  const label = name.toLowerCase();
  const category = categoryId.toLowerCase();
  if (category === "mini-bucket" || category === "mini-buckets" || label.includes("mini bucket")) {
    return { packagingId: "bucket", packagingQty: 1 };
  }
  if (label.includes("loaded") && label.includes("burger")) {
    return { packagingId: "loaded-box", packagingQty: 1 };
  }
  if (label.includes("mini") && label.includes("burger")) {
    return { packagingId: "mini-burger-box", packagingQty: 1 };
  }
  if (category === "burgers" || category === "burger-epic-special" || label.includes("burger")) {
    return { packagingId: "burger-box", packagingQty: 1 };
  }
  return null;
}

async function main() {
  if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
    throw new Error("Seed runs only against the local Firebase emulators. Set FIRESTORE_EMULATOR_HOST and FIREBASE_AUTH_EMULATOR_HOST.");
  }
  const now = Timestamp.now();
  let addedCategories = 0;
  let addedProducts = 0;

  for (const [index, category] of categories.entries()) {
    const ref = db().collection("categories").doc(category.id);
    if ((await ref.get()).exists) continue;
    addedCategories += 1;
    await ref.set({
      name: category.name,
      sortOrder: index,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
  }
  for (const [index, product] of products.entries()) {
    const ref = db().collection("products").doc(product.id);
    const inventory = db().collection("inventory").doc(product.id);
    if (!(await inventory.get()).exists) {
      await inventory.set({ trackStock: false, onHand: 0, updatedAt: now });
    }
    if ((await ref.get()).exists) continue;
    addedProducts += 1;
    await ref.set({
      name: product.name,
      description: product.description || "",
      price: product.price,
      image: "",
      categoryId: product.categoryId,
      category: product.category,
      isAvailable: true,
      isActive: true,
      sortOrder: index,
      parcelCharge: product.parcelCharge ?? 5,
      taxRate: 0,
      charges: 0,
      discount: 0,
      ...(defaultPackaging(product.name, product.categoryId) || { packagingId: "", packagingQty: 0 }),
      createdAt: now,
      updatedAt: now,
    });
  }
  let packaged = 0;
  const savedProducts = await db().collection("products").get();
  for (const doc of savedProducts.docs) {
    const data = doc.data();
    if (data.packagingId !== undefined) continue;
    const assigned = defaultPackaging(String(data.name || ""), String(data.categoryId || ""));
    packaged += 1;
    await doc.ref.set(assigned || { packagingId: "", packagingQty: 0 }, { merge: true });
  }
  const stockedProducts = await db().collection("products").get();
  for (const doc of stockedProducts.docs) {
    const data = doc.data();
    const uses = Array.isArray(data.packagingUses)
      ? data.packagingUses
      : data.packagingId && Number(data.packagingQty) > 0
        ? [{ inventoryId: data.packagingId, quantity: Number(data.packagingQty), unit: "pcs" }]
        : [];
    const korean = String(data.name || "").toLowerCase().includes("korean");
    const next = korean && !uses.some((use) => use.inventoryId === "korean-sauce")
      ? [...uses, { inventoryId: "korean-sauce", quantity: 10, unit: "g" }]
      : uses;
    if (JSON.stringify(next) === JSON.stringify(data.packagingUses)) continue;
    if (!next.length) continue;
    await doc.ref.set({ packagingUses: next }, { merge: true });
  }
  for (const item of packagingItems) {
    const ref = db().collection("packaging").doc(item.id);
    if ((await ref.get()).exists) continue;
    await ref.set({
      name: item.name,
      availableQty: 0,
      unit: item.baseUnit,
      baseUnit: item.baseUnit,
      packSize: item.packSize,
      packLabel: item.packLabel,
      lowStockAt: item.lowStockAt,
      createdAt: now,
      updatedAt: now,
    });
  }
  await db().collection("settings").doc("business").set({
    shopName: "EPIC SNACKS",
    billPrefix: "ES",
    parcelCharge: 20,
    taxRate: 0,
    updatedAt: now,
  }, { merge: true });
  await staff("admin@epicsnacks.local", "admin@123", "admin", "Admin", "admin@123");
  await staff("cashier@epicsnacks.local", "EpicCashier#2026", "cashier", "Cashier");
  console.log(`Emulator seed complete. Added ${addedCategories} categories and ${addedProducts} products. Packaging set on ${packaged} products. Existing menu items were left unchanged.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
