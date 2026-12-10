import AuthGate from "@/components/auth/AuthGate";
import Header from "@/components/layout/Header";
import Dashboard from "@/components/dashboard/Dashboard";

export default function Home() {
  return (
    <AuthGate>
      <main className="flex h-dvh flex-col overflow-hidden bg-neutral-100">
        <Header />
        <Dashboard />
      </main>
    </AuthGate>
  );
}
