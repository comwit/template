import { DetailScreen } from "@/lib/components/ui/app-screen";
import Notices from "@/services/app/page/notices";

export const metadata = { title: "공지" };

export default function Page() {
  return (
    <DetailScreen fallback="/account" title="공지">
      <Notices />
    </DetailScreen>
  );
}
