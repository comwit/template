import { siteInfo } from "@/lib/site-info";
import { sampleCourse } from "@/lib/course-mode";

/** 운영자 정보. 내용은 `src/lib/site-info.ts` 에서 고친다. */
export function SiteFooter() {
  return (
    <footer className="course-footer">
      <strong>{siteInfo.name}</strong>
      <p>
        {siteInfo.company} · 대표 {siteInfo.owner} · 사업자등록번호{" "}
        {siteInfo.businessNumber} · 통신판매업 {siteInfo.mailOrderNumber}
        <br />
        {[siteInfo.address, siteInfo.hours, siteInfo.phone, siteInfo.email]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {sampleCourse && (
        <p>견본 플랫폼이에요. 실제로 결제되거나 수강이 등록되지 않아요.</p>
      )}
    </footer>
  );
}
