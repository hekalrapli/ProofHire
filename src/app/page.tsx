import RoleGuard from "@/components/auth/RoleGuard";

export default function HomePage() {
  return (
    <main className="flex flex-1">
      <RoleGuard />
    </main>
  );
}
