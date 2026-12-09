function readPackagingUses(data: Record<string, unknown>) {
  if (Array.isArray(data.packagingUses)) {
    return data.packagingUses.flatMap((entry) => {
      if (!entry || typeof entry !== "object") return [];
      const use = entry as Record<string, unknown>;
      const inventoryId = typeof use.inventoryId === "string" ? use.inventoryId : "";
      const quantity = Number(use.quantity) || 0;
      const unit = typeof use.unit === "string" ? use.unit : "pcs";
      return inventoryId && quantity > 0 ? [{ inventoryId, quantity, unit }] : [];
    });
  }
  const inventoryId = typeof data.packagingId === "string" ? data.packagingId : "";
  const quantity = Number(data.packagingQty) || 0;
  return inventoryId && quantity > 0 ? [{ inventoryId, quantity, unit: "pcs" }] : [];
}

export function categorySlug(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "menu";
}

export function presentProduct(id: string, data: Record<string, unknown>) {
  const categoryName = String(data.category || data.categoryName || data.categoryId || "Menu");
  const categoryId = typeof data.categoryId === "string" && data.categoryId ? data.categoryId : categorySlug(categoryName);
  return {
    id,
    name: String(data.name || ""),
    description: typeof data.description === "string" ? data.description : "",
    price: Number(data.price) || 0,
    image: typeof data.image === "string" ? data.image : "",
    categoryId,
    categoryName,
    parcelCharge: Number(data.parcelCharge) || 0,
    taxRate: Number(data.taxRate) || 0,
    charges: Number(data.charges) || 0,
    discount: Number(data.discount) || 0,
    packagingId: typeof data.packagingId === "string" ? data.packagingId : "",
    packagingQty: Math.max(0, Number(data.packagingQty) || 0),
    packagingUses: readPackagingUses(data),
    isAvailable: data.isAvailable !== false && data.available !== false,
    isActive: data.isActive !== false,
    sortOrder: Number(data.sortOrder) || 0,
  };
}
