import { DesktopShopNavigation } from "@/services/app/page/layout/shop-header";
import { AppGroupLayout } from "@/lib/components/ui/app-group-layout";
import { AppScreen } from "@/lib/components/ui/app-screen";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <AppGroupLayout>
      <DesktopShopNavigation />
      <AppScreen>{children}</AppScreen>
    </AppGroupLayout>
  );
}
