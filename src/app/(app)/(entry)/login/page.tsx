import { DetailScreen } from "@/lib/components/ui/app-screen";
import Login from "@/services/app/page/login";

export default function Page() {
  return (
    <DetailScreen fallback="/account">
      <Login />
    </DetailScreen>
  );
}
