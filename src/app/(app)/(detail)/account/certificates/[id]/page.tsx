import { DetailScreen } from "@/lib/components/ui/app-screen";
import { Suspense } from "react";
import Certificate, {
  CertificateSkeleton,
} from "@/services/app/page/certificate";

type Params = Promise<{ id: string }>;

// URL 데이터(params)는 Suspense 아래에서 읽어야 App Shell이 즉시 뜬다 (Next instant navigation 검증).
// fallback 은 null 이 아니라 화면과 같은 모양의 뼈대다(레이아웃 시프트 없음).
export default function Page({ params }: { params: Params }) {
  return (
    <DetailScreen fallback="/account/courses">
      <Suspense fallback={<CertificateSkeleton />}>
        <CertificateRoute params={params} />
      </Suspense>
    </DetailScreen>
  );
}

async function CertificateRoute({ params }: { params: Params }) {
  const { id } = await params;
  return <Certificate certificateId={id} />;
}
