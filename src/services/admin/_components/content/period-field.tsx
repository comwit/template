"use client";
import { X } from "lucide-react";
import { Button } from "@/lib/components/ui/button";
import { DatePicker } from "@/lib/components/ui/date-picker";
import { TimePicker } from "@/lib/components/ui/time-picker";
import { kstInputToTime, kstInputValue } from "@/lib/kst";

/** 한국 시간으로 고르는 날짜와 시각. 값은 UTC ms 이고 비우면 null 이다. */
export function TimeField({
  label,
  helperText,
  value,
  onChange,
}: {
  label: string;
  helperText?: string;
  value: number | null;
  onChange(value: number | null): void;
}) {
  const [date = "", time = ""] = kstInputValue(value).split("T");
  return (
    <div role="group" aria-label={label} className="min-w-0 space-y-1.5">
      <p className="text-label font-semibold text-foreground">{label}</p>
      <div className="flex items-center gap-2">
        <DatePicker
          className="min-w-0 flex-1"
          value={date}
          placeholder="날짜"
          labels={{ title: label }}
          onChange={(next) =>
            onChange(next ? kstInputToTime(`${next}T${time || "00:00"}`) : null)
          }
        />
        <TimePicker
          className="w-28"
          value={time}
          title={label}
          placeholder="시각"
          stepMinutes={30}
          disabled={!date}
          onChange={(next) => onChange(kstInputToTime(`${date}T${next}`))}
        />
        {value !== null && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`${label} 비우기`}
            onClick={() => onChange(null)}
          >
            <X />
          </Button>
        )}
      </div>
      {helperText && (
        <p className="text-caption text-muted-foreground">{helperText}</p>
      )}
    </div>
  );
}

export function PeriodField({
  startsAt,
  endsAt,
  onChange,
}: {
  startsAt: number | null;
  endsAt: number | null;
  onChange(period: { startsAt?: number | null; endsAt?: number | null }): void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TimeField
        label="시작"
        helperText="비우면 바로 시작합니다."
        value={startsAt}
        onChange={(value) => onChange({ startsAt: value })}
      />
      <TimeField
        label="끝"
        helperText="이 시각이 되면 닫힙니다. 비우면 계속합니다."
        value={endsAt}
        onChange={(value) => onChange({ endsAt: value })}
      />
    </div>
  );
}
