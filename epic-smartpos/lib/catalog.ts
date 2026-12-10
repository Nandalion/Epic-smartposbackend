export interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  categoryId: string;
  categoryName?: string;
  active?: boolean;
  parcelCharge?: number;
  packagingUses?: { inventoryId: string; quantity: number; unit: string }[];
}
