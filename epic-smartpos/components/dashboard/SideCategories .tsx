"use client";

import type { LucideIcon } from "lucide-react";
import {
  Beef,
  Cookie,
  Croissant,
  Drumstick,
  Flame,
  GlassWater,
  Hamburger,
  IceCreamCone,
  Pizza,
  Popcorn,
  Sandwich,
  Soup,
  Utensils,
} from "lucide-react";

export interface Category {
  id: string;
  name: string;
  icon: LucideIcon;
}

export const CATEGORIES: readonly Category[] = [
  { id: "classy-crispy-chicken", name: "Classy Crispy Chicken", icon: Drumstick },
  { id: "burgers", name: "Burgers", icon: Hamburger },
  { id: "pizza", name: "Pizza", icon: Pizza },
  { id: "sandwiches", name: "Sandwiches", icon: Sandwich },
  { id: "mini-buckets", name: "Mini Buckets", icon: Soup },
  { id: "bucket-combo", name: "Bucket Combo", icon: Utensils },
  { id: "panini", name: "Panini", icon: Sandwich },
  { id: "wings", name: "Wings", icon: Drumstick },
  { id: "strips", name: "Strips", icon: Beef },
  { id: "french-fries", name: "French Fries", icon: Flame },
  { id: "momos", name: "Momos", icon: Cookie },
  { id: "loaded-fries", name: "Loaded Fries", icon: Flame },
  { id: "drinks", name: "Drinks", icon: GlassWater },
  { id: "jumbo-rolls", name: "Jumbo Rolls", icon: Croissant },
  { id: "mojito", name: "Mojito", icon: GlassWater },
  { id: "milkshakes", name: "Milkshakes", icon: IceCreamCone },
  { id: "burger-epic-special", name: "Burger Epic Special", icon: Hamburger },
  { id: "popcorns", name: "Popcorns", icon: Popcorn },
] as const;

export const SORTED_CATEGORIES: readonly Category[] = [...CATEGORIES].sort((a, b) =>
  a.name.localeCompare(b.name, "en", { sensitivity: "base" })
);

interface SideCategoriesProps {
  activeId?: string;
  counts?: Record<string, number>;
  categories?: { id: string; name: string }[];
  onSelect?: (category: Category) => void;
}

function SideCategories({ activeId, counts = {}, categories, onSelect }: SideCategoriesProps) {
  const items = (categories?.length ? categories : SORTED_CATEGORIES).map((category) => ({
    id: category.id,
    name: category.name,
    icon: CATEGORIES.find((item) => item.id === category.id)?.icon ?? Utensils,
  }));

  return (
    <aside className="h-auto max-h-28 min-w-0 max-w-full shrink-0 overflow-x-auto rounded-2xl bg-red-600 p-2 md:h-full md:max-h-none md:overflow-x-hidden md:overflow-y-auto">
      <nav aria-label="Menu categories">
        <ul className="flex w-max gap-1 md:w-auto md:flex-col">
          {items.map((category) => {
            const isActive = category.id === activeId;
            const Icon = category.icon;
            const count = counts[category.id] ?? 0;

            return (
              <li key={category.id} className="min-w-0 md:w-full">
                <button
                  type="button"
                  onClick={() => onSelect?.(category)}
                  aria-current={isActive ? "true" : undefined}
                  className={`flex h-11 w-max min-w-0 items-center gap-2 rounded-lg px-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white md:h-auto md:w-full md:py-2 ${
                    isActive ? "bg-white text-red-600" : "text-white hover:bg-white/15"
                  } ${count === 0 && !isActive ? "opacity-70" : ""}`}
                >
                  <Icon size={16} className="shrink-0" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate text-[13px] font-semibold leading-snug md:whitespace-normal">
                    {category.name}
                  </span>
                  <span className={`text-[11px] font-bold ${isActive ? "text-red-400" : "text-white/80"}`}>
                    {count}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}

export default SideCategories;
