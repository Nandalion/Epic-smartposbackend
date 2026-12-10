const STORAGE_KEY = "epic-smartpos.staff";

export interface StaffProfile {
  name: string;
  counter: string;
}

export function loadStaffProfile(): StaffProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { name: "Cashier", counter: "Front counter" };
    const parsed = JSON.parse(raw) as Partial<StaffProfile>;
    return {
      name: parsed.name?.trim() || "Cashier",
      counter: parsed.counter?.trim() || "Front counter",
    };
  } catch {
    return { name: "Cashier", counter: "Front counter" };
  }
}

export function saveStaffProfile(profile: StaffProfile) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      name: profile.name.trim() || "Cashier",
      counter: profile.counter.trim() || "Front counter",
    })
  );
}
