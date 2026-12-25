"use client";
import { useState } from "react";
import { Button } from "@/lib/components/ui/button";
import { Input } from "@/lib/components/ui/input";
import { TextField } from "@/lib/components/ui/text-field";
import {
  RefundAmountField,
  RefundCalculation,
} from "@/services/admin/_components/refund-amount";
import {
  checkRefundAmount,
  formatWon,
  type OrderView,
  type RefundInput,
} from "@/lib/course";
export function RefundForm({
  order,
  busy,
  onRefund,
}: {
  order: OrderView;
  busy: boolean;
  onRefund(request: Omit<RefundInput, "requestKey">): void;
}) {
  // 이미 끝낸 주문에 더 돌려줄 때는 계산이 없다. 남은 금액 안에서 직접 정한다.
  const quote = order.refundQuote;
  const limits = {
    amount: quote?.amount ?? 0,
    max: quote?.max ?? order.payment?.refundableAmount ?? 0,
  };
  const [reason, setReason] = useState("");
  const [value, setValue] = useState(limits.amount ? String(limits.amount) : "");
  const amount = Number(value);
  const problem = value ? checkRefundAmount(limits, amount, reason) : null;
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onRefund({ orderId: order.id, reason, amount });
      }}
    >
      <h3 className="text-title-md">{quote ? "환불" : "추가 환불"}</h3>
      {quote ? <RefundCalculation quote={quote} /> : null}
      <RefundAmountField
        value={value}
        max={limits.max}
        error={reason ? problem : null}
        onChange={setValue}
      />
      <TextField
        label="환불 사유"
        required
        helperText="손님의 주문 화면에 보입니다."
      >
        <Input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          minLength={2}
          maxLength={120}
          required
        />
      </TextField>
      <Button
        type="submit"
        variant="destructive"
        disabled={busy || !value || Boolean(problem)}
      >
        {value ? `${formatWon(amount)} 환불` : "환불"}
      </Button>
    </form>
  );
}
