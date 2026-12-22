import { Suspense } from "react";
import { AdminLayout } from "@/services/admin/page/layout";

// Keep request-time authentication below a null boundary with Cache Components.
export const instant = false;

export default function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <AdminLayout>{children}</AdminLayout>
    </Suspense>
  );
}
