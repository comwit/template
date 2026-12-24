"use client";
import { useRef, type ReactNode } from "react";
import { Button } from "@/lib/components/ui/button";
import { Input } from "@/lib/components/ui/input";

/**
 * 파일을 고르는 단추. 브라우저마다 모양이 다른 기본 파일 칸은 숨기고 이 단추가 대신 연다.
 * 고른 뒤에는 칸을 비워서 같은 파일을 다시 골라도 `onFile` 이 불린다.
 */
export function FileButton({
  label,
  text,
  busyText = "올리는 중…",
  helperText,
  accept,
  required,
  disabled,
  busy,
  icon,
  onFile,
}: {
  /** 단추 위에 나오는 칸 이름 */
  label: string;
  /** 단추 글자. 예: 사진 고르기 */
  text: string;
  busyText?: string;
  helperText?: string;
  accept: string;
  /** 이름 옆에 필수 표시(*)만 붙인다. 값 검사는 저장하는 쪽이 한다. */
  required?: boolean;
  disabled?: boolean;
  /** 올리는 동안 단추를 잠그고 `busyText` 를 보여 준다. */
  busy?: boolean;
  icon?: ReactNode;
  onFile(file: File): void;
}) {
  const picker = useRef<HTMLInputElement>(null);
  return (
    <div className="flex w-full flex-col items-start gap-1.5">
      <p className="text-label font-semibold text-foreground">
        {label}
        {required ? (
          <span aria-hidden="true" className="text-destructive">
            {" "}
            *
          </span>
        ) : null}
      </p>
      <Button
        type="button"
        variant="outline"
        disabled={disabled || busy}
        aria-label={`${label}, ${text}`}
        onClick={() => picker.current?.click()}
      >
        {icon}
        {busy ? busyText : text}
      </Button>
      <Input
        ref={picker}
        bare
        hidden
        type="file"
        accept={accept}
        aria-label={label}
        disabled={disabled || busy}
        onChange={(event) => {
          const input = event.currentTarget;
          const file = input.files?.[0];
          input.value = "";
          if (file) onFile(file);
        }}
      />
      {helperText ? (
        <p className="text-caption text-muted-foreground">{helperText}</p>
      ) : null}
    </div>
  );
}
