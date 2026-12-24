import Link from "next/link";
import { Button } from "@/lib/components/ui/button";

/** 견본 플랫폼에서 로그인·가입 주소로 바로 들어왔을 때 보여 준다. */
export function SampleNotice({ title }: { title: string }) {
  return (
    <main className="course-narrow">
      <h1 className="course-title">{title}</h1>
      <p className="mb-6 text-body text-soft-foreground">
        견본 플랫폼이라 로그인과 결제가 없어요. 수강 신청과 진도는 이
        브라우저에만 남아요.
      </p>
      <Button asChild>
        <Link href="/courses">강의 둘러보기</Link>
      </Button>
    </main>
  );
}
