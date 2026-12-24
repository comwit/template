/**
 * 견본 플랫폼인지 여부. 기본은 견본이다. 견본 강의를 보여 주고 수강 신청, 진도, 질문은 이 브라우저에만 남긴다.
 *
 * 실제로 열 때는 `open-course` 스킬을 따른다. DB·저장소를 연결하고 견본을 그대로 옮긴 다음
 * `NEXT_PUBLIC_COURSE_MODE=live` 를 넣으면 `src/services/app/state/source.ts` 가 견본 대신 실제 API 를 고른다.
 */
export const sampleCourse = process.env.NEXT_PUBLIC_COURSE_MODE !== "live";
