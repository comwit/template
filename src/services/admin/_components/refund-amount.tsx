"use client";
import { Input } from "@/lib/components/ui/input";
import { TextField } from "@/lib/components/ui/text-field";
import { formatWon, type RefundQuoteView } from "@/lib/course";

/** 계산한 환불 금액과 근거. 관리자는 이 금액에서 늘릴 수만 있다. */
export function RefundCalculation({ quote }: { quote: RefundQuoteView }) {
  return (
    <div className="space-y-2 rounded-control bg-secondary px-3 py-3 text-body-sm">
      <dl className="grid grid-cols-[1fr_auto] gap-y-1.5 [&_dd]:text-right [&_dd]:tabular-nums">
        <dt className="text-soft-foreground">결제 금액</dt>
        <dd>{quote.paidLabel}</dd>
        {quote.lines.map((line, index) => (
          <div key={index} className="contents">
            <dt className="min-w-0 pr-4 text-soft-foreground">
              <span className="block truncate">{line.title}</span>
              <span className="block text-caption text-muted-foreground">
                {line.formula}
              </span>
            </dt>
            <dd>{line.deductionLabel}</dd>
          </div>
        ))}
        {quote.refunded ? (
          <>
            <dt className="text-soft-foreground">이미 돌려준 금액</dt>
            <dd>−{quote.refundedLabel}</dd>
          </>
        ) : null}
        <dt className="border-t border-border pt-2 font-semibold">
          계산한 환불 금액
        </dt>
        <dd className="border-t border-border pt-2 font-semibold">
          {quote.amountLabel}
        </dd>
      </dl>
      <p className="text-caption text-muted-foreground">{quote.summary}</p>
    </div>
  );
}

export function RefundAmountField(props: {
  value: string;
  max: number;
  error?: string | null;
  onChange(value: string): void;
}) {
  return (
    <TextField
      label="돌려줄 금액"
      required
      helperText={`${formatWon(props.max)}까지 늘릴 수 있습니다.`}
      error={props.error}
    >
      <Input
        inputMode="numeric"
        value={props.value}
        onChange={(event) =>
          props.onChange(event.target.value.replace(/\D/g, ""))
        }
      />
    </TextField>
  );
}
