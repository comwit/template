import { DetailScreen } from "@/lib/components/ui/app-screen";
import Signup from "@/services/app/page/signup";

export default function Page() {
  return (
    <DetailScreen fallback="/account">
      <Signup />
    </DetailScreen>
  );
}
