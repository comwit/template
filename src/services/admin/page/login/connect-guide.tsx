"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "@comwit/ui/icons";
import { Button } from "@/lib/components/ui/button";
import { cn } from "@/lib/utils";
import { SETUP_PROMPT } from "@/lib/setup-prompt";
import { adminCard } from "@/services/admin/_components";

/** 견본 플랫폼에는 로그인할 DB가 없다. 관리자 주소에서는 연결하는 방법을 보여 준다. */
export function ConnectGuide() {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary px-6 py-10">
      <div className={cn(adminCard, "w-full max-w-[420px] space-y-4 p-8")}>
        <h1 className="text-title-lg">관리자는 연결한 뒤에 열려요</h1>
        <p className="text-body-sm text-soft-foreground">
          지금은 견본 플랫폼이에요. 아래 글의 빈칸을 채워 AI 채팅에 보내면 내
          강의에 맞게 바꾸고 관리자를 열어 줘요. 모르는 칸은 비워 두세요.
        </p>
        <p className="rounded-control bg-muted p-4 text-body-sm leading-relaxed break-keep whitespace-pre-line">
          {SETUP_PROMPT}
        </p>
        <Button
          size="lg"
          className="w-full"
          onClick={() =>
            navigator.clipboard.writeText(SETUP_PROMPT).then(
              () => setCopied(true),
              // 복사가 막힌 브라우저에서는 위 글을 직접 골라 복사한다.
              () => setCopied(false),
            )
          }
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
          {copied ? "복사했어요" : "글 복사하기"}
        </Button>
      </div>
    </div>
  );
}
