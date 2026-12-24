"use client";

import { Suspense } from "react";
import { CourseCardBones } from "@/services/app/_components/course-card";
import { SiteFooter } from "@/services/app/_components/site-footer";
import { HomeContent } from "./content";

// 넘기는 배너를 위에 두고 분야와 강의를 바로 이어 보여 준다. 사진 한 장으로 첫 화면을 채우지 않는다.
// 배너가 없으면 빈 자리 없이 강의로 시작한다.
export default function Home() {
  return (
    <main>
      <Suspense
        fallback={
          <ul aria-busy="true" className="course-section course-grid">
            {Array.from({ length: 8 }, (_, index) => (
              <li key={index}>
                <CourseCardBones />
              </li>
            ))}
          </ul>
        }
      >
        <HomeContent />
      </Suspense>
      <SiteFooter />
    </main>
  );
}
