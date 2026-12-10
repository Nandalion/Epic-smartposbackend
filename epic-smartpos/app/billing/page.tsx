import AuthGate from "@/components/auth/AuthGate";
import BillingHistory from "@/components/billing/BillingHistory";

export default function BillingPage() {
  return (
    <AuthGate>
      <BillingHistory />
    </AuthGate>
  );
}
