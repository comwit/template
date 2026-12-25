"use client";
import { useRef } from "react";
import { ImagePlus } from "lucide-react";
import { Button } from "@/lib/components/ui/button";
import { Input } from "@/lib/components/ui/input";

/** 사진을 고르는 단추. 브라우저의 기본 파일 칸은 숨긴다. */
export function FileButton({
  busy,
  onFile,
}: {
  busy: boolean;
  onFile(file: File): void;
}) {
  const picker = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="h-20 flex-col !rounded-control px-4"
        disabled={busy}
        onClick={() => picker.current?.click()}
      >
        <ImagePlus aria-hidden="true" />
        사진 올리기
      </Button>
      <Input
        ref={picker}
        bare
        hidden
        type="file"
        accept="image/png,image/jpeg,image/webp"
        aria-label="리뷰 사진"
        onChange={(event) => {
          const input = event.currentTarget;
          const file = input.files?.[0];
          input.value = "";
          if (file) onFile(file);
        }}
      />
    </>
  );
}
