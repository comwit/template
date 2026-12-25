"use client";

import type { RefundQuoteView } from "@/lib/course";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/lib/components/ui/accordion";

/** 돌려받을 금액과 계산한 방법. 관리자가 보는 계산과 같다. 순수 UI. */
export function RefundEstimate({ quote }: { quote: RefundQuoteView }) {
  return (
    <div>
      <dl className="grid grid-cols-[1fr_auto] gap-y-2.5 text-body [&_dd]:text-right [&_dd]:tabular-nums">
        <dt className="text-soft-foreground">낸 금액</dt>
        <dd>{quote.paidLabel}</dd>
        {quote.lines.map((line, index) => (
          <div key={index} className="contents">
            <dt className="min-w-0 pr-6 text-soft-foreground">
              {quote.lines.length > 1 ? (
                <span className="block break-keep">{line.title}</span>
              ) : (
                <span className="block">들은 만큼 빼는 금액</span>
              )}
              <span className="block text-body-sm break-keep">
                {line.formula}
              </span>
            </dt>
            <dd>{line.deductionLabel}</dd>
          </div>
        ))}
        {quote.refunded ? (
          <>
            <dt className="text-soft-foreground">이미 돌려드린 금액</dt>
            <dd>−{quote.refundedLabel}</dd>
          </>
        ) : null}
        <dt className="border-t border-border pt-4 text-[17px] font-semibold">
          돌려받을 금액
        </dt>
        <dd className="border-t border-border pt-4 text-[22px] font-bold tracking-tight">
          {quote.amountLabel}
        </dd>
      </dl>
      <p className="mt-2 text-body-sm break-keep">{quote.summary}</p>
    </div>
  );
}

/** 환불 기준. 결제 화면과 환불 신청에 같은 글이 나온다. */
export function RefundPolicy({ lines }: { lines: string[] }) {
  if (!lines.length) return null;
  return (
    <Accordion type="single" collapsible className="mt-4 border-y border-border">
      <AccordionItem value="policy">
        <AccordionTrigger>환불 기준</AccordionTrigger>
        <AccordionContent>
          <ul className="grid list-disc gap-1.5 pl-5 break-keep">
            {lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
