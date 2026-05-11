import { requireProviderOrAdmin } from "@/lib/auth";

export default async function TeamLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireProviderOrAdmin();

  return <>{children}</>;
}