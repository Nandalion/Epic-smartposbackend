"use client";

import { Search, X } from "lucide-react";

interface SearchBarProps {
  search: string;
  onSearch: (search: string) => void;
}

function SearchBar({ search, onSearch }: SearchBarProps) {
  return (
    <div className="relative min-w-0">
      <Search
        size={16}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
      />
      <input
        id="product-search"
        type="search"
        placeholder="Search the menu"
        value={search}
        onChange={(event) => onSearch(event.target.value)}
        className="w-full min-w-0 rounded-lg border border-neutral-200 py-2.5 pl-9 pr-10 text-sm outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100"
      />
      {search && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onSearch("")}
          className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-100"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}

export default SearchBar;
