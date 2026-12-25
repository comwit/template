import { DetailScreen } from "@/lib/components/ui/app-screen";
import Coupons from "@/services/app/page/coupons";

export const metadata = {
  title: "쿠폰",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <DetailScreen fallback="/account" title="쿠폰">
      <Coupons />
    </DetailScreen>
  );
}
