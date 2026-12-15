"use client";

import { AppShell } from "@/lib/components/ui/app-shell";
import { APP_TABS } from "./app-tabs";

import { ShopHeader } from "./shop-header";
import { useUser, type User } from "@/services/app/state/user";

/**
 * AppLayoutClient Component
 *
 * App service client layout:
 * - Hydrate server-resolved basic user data before the first state read.
 * - Render app UI such as the header and navigation.
 *
 * Storefront UI lives in the child page and shell components.
 */
export function AppLayoutClient({
  children,
  initialUser,
}: {
  children: React.ReactNode;
  initialUser: User | null;
}) {
  // Do not subscribe to user state in this adapter; children own subscriptions and UI.
  // null is a successful confirmed anonymous result; do not skip it with hydrate(null).
  useUser.hydrate({ me: { data: initialUser } });

  return (
    <AppShell tabs={APP_TABS} top={<ShopHeader />}>
      {children}
    </AppShell>
  );
}
