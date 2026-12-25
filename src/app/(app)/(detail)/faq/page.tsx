import { DetailScreen } from "@/lib/components/ui/app-screen";
import Faq from "@/services/app/page/faq";

export const metadata = { title: "자주 묻는 것" };

export default function Page() {
  return (
    <DetailScreen fallback="/account" title="자주 묻는 것">
      <Faq />
    </DetailScreen>
  );
}
