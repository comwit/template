import { DesktopShopNavigation } from "@/services/app/page/layout/shop-header";
import type { ReactNode } from "react";

import { AppGroupLayout } from "@/lib/components/ui/app-group-layout";

/**
 * (entry) holds standalone screens without app chrome: login, onboarding, invite, payment.
 * They share the session, <Ssgoi> and scroller of (app); only desktop shows the store menu.
 * Each page still renders AppScreen; omit `bar` (boundary only, no app bar) when the screen owns its top edge.
 */
export default function EntryLayout({ children }: { children: ReactNode }) {
  return (
    <AppGroupLayout>
      <DesktopShopNavigation />
      {children}
    </AppGroupLayout>
  );
}
