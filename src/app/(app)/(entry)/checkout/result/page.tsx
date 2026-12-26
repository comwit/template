import { DetailScreen } from "@/lib/components/ui/app-screen";
import CheckoutResult from "@/services/app/page/checkout-result";

export default function Page() {
  return (
    <DetailScreen fallback="/account/courses">
      <CheckoutResult />
    </DetailScreen>
  );
}
