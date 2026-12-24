import type {
  CertificateView,
  EnrollmentView,
  OrderView,
  PurchaseView,
  QuestionView,
  ReviewView,
} from "@/lib/course";
import type { User } from "@/services/app/api/user";
import { read, write } from "./browser";
import { courseSummary, sampleData } from "./catalog";

/** 로그인 없이 쓰는 견본 수강생. 강의실과 신청 화면이 로그인한 수강생과 같은 길로 열린다. */
export const visitor: User = {
  id: "sample-student",
  name: "견본 수강생",
  email: "sample@example.com",
  emailVerified: true,
  createdAt: new Date(0),
  updatedAt: new Date(0),
};

type Learning = {
  startedAt: number;
  lastLessonId: string | null;
  completedAt: number | null;
  progress: { lessonId: string; positionSeconds: number; completed: boolean }[];
};
type Saved = {
  learning: Record<string, Learning>;
  orders: OrderView[];
  purchases: PurchaseView[];
  reviews: ReviewView[];
  questions: QuestionView[];
};
const KEY = "sample-course:1";
const empty: Saved = {
  learning: {},
  orders: [],
  purchases: [],
  reviews: [],
  questions: [],
};
/** 이 브라우저에 남긴 신청·진도. 서버는 볼 수 없어 빈 기록으로 답한다(화면은 `VisitorOnly` 와 상세의 재조회로 맞춘다). */
export const load = (): Saved => ({ ...empty, ...read(KEY, empty) });
export const update = (patch: Partial<Saved>) =>
  write(KEY, { ...load(), ...patch });

export const dateLabel = (time = Date.now()) =>
  new Date(time).toLocaleDateString("ko-KR", {
    month: "long",
    day: "numeric",
  });
export function findCourse(id: string) {
  const course = sampleData.courses.find((entry) => entry.id === id);
  if (!course) throw new Error("강의를 찾을 수 없어요.");
  return course;
}
const certificateId = (courseId: string) => `certificate-${courseId}`;

/** 강의실을 연다. 이미 듣고 있으면 진도를 그대로 둔다. */
export function enroll(courseIds: string[]) {
  const { learning } = load();
  const opened = courseIds
    .filter((id) => !learning[id])
    .map((id): [string, Learning] => [
      findCourse(id).id,
      { startedAt: Date.now(), lastLessonId: null, completedAt: null, progress: [] },
    ]);
  update({ learning: { ...learning, ...Object.fromEntries(opened) } });
}

export function presentEnrollment(courseId: string): EnrollmentView | null {
  const entry = load().learning[courseId];
  if (!entry) return null;
  const course = courseSummary(findCourse(courseId));
  const completed = entry.progress.filter((item) => item.completed).length;
  return {
    id: `enrollment-${courseId}`,
    courseId,
    courseTitle: course.title,
    courseSlug: course.slug,
    thumbnail: course.thumbnail,
    userId: visitor.id,
    userEmail: visitor.email,
    userName: visitor.name,
    orderId: null,
    source: "free",
    sourceLabel: "견본",
    status: "active",
    statusLabel: "수강 중",
    progressPercent: Math.round((completed / course.lessonCount) * 100),
    completedLessons: completed,
    lessonCount: course.lessonCount,
    lastLessonId: entry.lastLessonId,
    startedLabel: dateLabel(entry.startedAt),
    completedLabel: entry.completedAt ? dateLabel(entry.completedAt) : null,
    expiresLabel: null,
    certificateId: entry.completedAt ? certificateId(courseId) : null,
  };
}

export function presentCertificates(): CertificateView[] {
  return Object.entries(load().learning).flatMap(([courseId, entry]) => {
    if (!entry.completedAt) return [];
    const course = findCourse(courseId);
    return {
      id: certificateId(courseId),
      number: `견본-${String(entry.completedAt).slice(-6)}`,
      enrollmentId: `enrollment-${courseId}`,
      courseId,
      courseTitle: course.title,
      instructorName: course.instructorName,
      userName: visitor.name,
      userEmail: visitor.email,
      totalDurationLabel: course.totalDurationLabel,
      issuedLabel: dateLabel(entry.completedAt),
      issuedAt: new Date(entry.completedAt).toISOString(),
    };
  });
}
