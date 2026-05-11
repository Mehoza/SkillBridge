import { requireSignedIn } from "@/lib/auth";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireSignedIn();

  return <>{children}</>;
}