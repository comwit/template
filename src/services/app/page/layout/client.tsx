"use client";

import { AppShell } from "@/lib/components/ui/app-shell";
import { useUser, type User } from "@/services/app/state/user";
import { APP_TABS } from "./app-tabs";

/**
 * AppLayoutClient Component
 *
 * App service client layout:
 * - Hydrate server-resolved basic user data before the first state read.
 * - Render the app shell: the one scroller, page transitions and back navigation.
 *
 * The header and tab bar belong to the route-group layouts under src/app/(app).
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

  return <AppShell tabs={APP_TABS}>{children}</AppShell>;
}
