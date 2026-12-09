export type StaffRole = "admin" | "cashier";

declare global {
  namespace Express {
    interface Request {
      user?: {
        uid: string;
        email?: string;
        role: StaffRole;
        name: string;
      };
    }
  }
}

export {};
