import Home from "@/services/app/page/home";

// 홈은 관리자가 정한 구역을 순서대로 그린다. 직접 진입은 서비스 레이아웃 아래라 요청 시점에 SSR 되고(SEO),
// 앱 안에서 돌아오면 캐시로 바로 그린다(page.ai.md → Lists).
export default function Page() {
  return <Home />;
}
