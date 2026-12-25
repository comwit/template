"use client";
import { useState } from "react";
import { Button } from "@/lib/components/ui/button";
import { Alert } from "@/lib/components/ui/alert";
import { Textarea } from "@/lib/components/ui/textarea";
import { TextField } from "@/lib/components/ui/text-field";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/lib/components/ui/dialog";
import {
  RefundAmountField,
  RefundCalculation,
} from "@/services/admin/_components/refund-amount";
import {
  checkRefundAmount,
  formatWon,
  type RefundRequestView,
} from "@/lib/course";
export function DecisionDialog(props: {
  open: boolean;
  approve: boolean;
  request: RefundRequestView | null;
  busy: boolean;
  error: string | null;
  onConfirm(note: string, amount?: number): void;
  onClose(): void;
}) {
  const [note, setNote] = useState("");
  const r = props.request;
  const quote = props.approve ? (r?.quote ?? null) : null;
  const [value, setValue] = useState(quote?.amount ? String(quote.amount) : "");
  const amount = Number(value);
  const more = Boolean(quote && amount > quote.amount);
  const problem = quote && value ? checkRefundAmount(quote, amount, note) : null;
  return (
    <Dialog
      open={props.open}
      onOpenChange={(open) => {
        if (!open) props.onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {props.approve ? "환불 승인" : "환불 거절"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {props.approve
              ? "승인하면 토스에서 바로 환불되고 수강 권한이 회수됩니다."
              : "거절 사유는 수강생에게 표시됩니다."}
          </DialogDescription>
        </DialogHeader>
        {r ? (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              props.onConfirm(note, quote ? amount : undefined);
            }}
          >
            <div className="space-y-1.5 rounded-control bg-secondary px-3 py-3 text-body-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="truncate font-mono">{r.displayNumber}</span>
                <span className="font-semibold tabular-nums">
                  {r.amountLabel}
                </span>
              </div>
              <p className="truncate text-soft-foreground">{r.itemTitle}</p>
              <p className="truncate text-caption text-muted-foreground">
                {r.customerEmail} · {r.createdLabel}
              </p>
              <p className="whitespace-pre-wrap border-t border-border pt-2">
                {r.reason}
              </p>
            </div>
            {!props.approve && r.quote?.amount ? (
              <Alert tone="warning">
                계산한 환불 금액이 {r.quote.amountLabel}입니다. 들은 만큼 뺀 금액은
                손님이 돌려받을 수 있는 돈이니, 분명한 이유가 있을 때만
                거절해주세요.
              </Alert>
            ) : null}
            {quote ? (
              <>
                <RefundCalculation quote={quote} />
                <RefundAmountField
                  value={value}
                  max={quote.max}
                  error={more ? null : problem}
                  onChange={setValue}
                />
              </>
            ) : null}
            <TextField
              label={
                !props.approve ? "거절 사유" : more ? "더 돌려주는 이유" : "처리 메모"
              }
              required={!props.approve || more}
              error={more ? problem : null}
              helperText={
                props.approve
                  ? "손님에게 보입니다. 승인하면 바로 환불되고 수강 권한이 회수됩니다."
                  : "손님에게 보입니다."
              }
            >
              <Textarea
                value={note}
                maxLength={500}
                rows={3}
                onChange={(e) => setNote(e.target.value)}
              />
            </TextField>
            {props.error ? (
              <Alert tone="destructive">{props.error}</Alert>
            ) : null}
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={props.onClose}
                disabled={props.busy}
              >
                취소
              </Button>
              <Button
                type="submit"
                variant={props.approve ? "default" : "destructive"}
                disabled={
                  props.busy ||
                  (props.approve
                    ? !value || Boolean(problem)
                    : note.trim().length < 2)
                }
              >
                {props.busy
                  ? "처리 중…"
                  : props.approve
                    ? value
                      ? `${formatWon(amount)} 환불 승인`
                      : "환불 승인"
                    : "거절"}
              </Button>
            </DialogFooter>
          </form>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
