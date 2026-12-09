export const openApi = {
  openapi: "3.0.3",
  info: {
    title: "EPIC Snacks POS API",
    version: "1.0.0",
    description: "Staff API. Send a Firebase ID token as Authorization: Bearer. Prices and totals are calculated on the server. Card and UPI amounts are cashier-confirmed records, not gateway authorizations.",
  },
  components: {
    securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" } },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    "/health": { get: { summary: "Process health", security: [] } },
    "/api/v1/health": { get: { summary: "API health", security: [] } },
    "/api/v1/auth/login": { post: { summary: "Staff email sign-in. Returns a Firebase ID token.", security: [] } },
    "/api/v1/auth/me": { get: { summary: "Verified staff profile" } },
    "/api/v1/products": { get: { summary: "Active products" }, post: { summary: "Create product (admin)" } },
    "/api/v1/categories": { get: { summary: "Categories" } },
    "/api/v1/bills": { get: { summary: "Bills" }, post: { summary: "Start a draft bill" } },
    "/api/v1/bills/held": { get: { summary: "Held bills" } },
    "/api/v1/bills/{id}/complete": { post: { summary: "Take payment and complete the bill" } },
    "/api/v1/reports/dashboard": { get: { summary: "Admin sales summary" } },
  },
};
