import { VisitorOnly } from "@/services/app/_components/visitor-only";

// 견본 플랫폼에서는 내 강의실·결제 내역·수료증을 방문자의 브라우저에서만 그린다(기록이 거기에만 있다).
export default function Layout({ children }: { children: React.ReactNode }) {
  return <VisitorOnly>{children}</VisitorOnly>;
}
