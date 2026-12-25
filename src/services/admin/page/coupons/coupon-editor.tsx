"use client";
import { Checkbox } from "@/lib/components/ui/checkbox";
import { Input } from "@/lib/components/ui/input";
import { SegmentedControl } from "@/lib/components/ui/segmented-control";
import { TextField } from "@/lib/components/ui/text-field";
import type { CouponInput } from "@/lib/commerce";
import {
  EditorDialog,
  PeriodField,
  ProductPicker,
} from "@/services/admin/_components/content";
import { useAdminCoupons } from "@/services/admin/state/coupons";

export function CouponEditor() {
  const coupons = useAdminCoupons((s) => ({
    draft: s.draft,
    busy: s.isSaving,
    error: s.error,
    actions: s.actions,
  }));
  const { draft, actions } = coupons;
  const update = (change: Partial<CouponInput>) =>
    actions.setDraft({ ...draft, ...change });
  const percent = draft.type === "percent";
  return (
    <EditorDialog
      open
      title={draft.id ? "쿠폰 수정" : "쿠폰 등록"}
      description="할인과 쓸 수 있는 조건을 정합니다."
      busy={coupons.busy}
      error={coupons.error}
      onSave={() => void actions.save()}
      onClose={actions.close}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="쿠폰 이름" required>
          <Input
            value={draft.name}
            maxLength={60}
            onChange={(event) => update({ name: event.target.value })}
            required
          />
        </TextField>
        <TextField
          label="쿠폰 코드"
          helperText="손님이 직접 적어서도 받습니다. 영문과 숫자를 씁니다."
          required
        >
          <Input
            value={draft.code}
            maxLength={40}
            onChange={(event) =>
              update({ code: event.target.value.toUpperCase() })
            }
            required
          />
        </TextField>
        <div className="space-y-1.5">
          <p className="text-label font-semibold">할인 방법</p>
          <SegmentedControl
            aria-label="할인 방법"
            value={draft.type}
            onValueChange={(type) =>
              update({ type: type as CouponInput["type"], value: 0 })
            }
            options={[
              { value: "fixed", label: "금액" },
              { value: "percent", label: "비율" },
            ]}
          />
        </div>
        <NumberField
          label={percent ? "할인 비율 (%)" : "할인 금액 (원)"}
          value={draft.value}
          min={1}
          max={percent ? 100 : undefined}
          onChange={(value) => update({ value: value ?? 0 })}
          required
        />
        <NumberField
          label="최소 상품 금액 (원)"
          helperText="쿠폰을 쓸 수 있는 상품의 할인 전 합계입니다."
          value={draft.minAmount}
          min={0}
          onChange={(value) => update({ minAmount: value ?? 0 })}
        />
        {percent && (
          <NumberField
            label="최대 할인 금액 (원)"
            helperText="비우면 제한하지 않습니다."
            value={draft.maxDiscount}
            min={1}
            onChange={(maxDiscount) => update({ maxDiscount })}
          />
        )}
        <NumberField
          label="한 사람이 받는 수"
          value={draft.perCustomerLimit}
          min={1}
          max={100}
          onChange={(value) => update({ perCustomerLimit: value ?? 1 })}
        />
        <NumberField
          label="모두 나눠 줄 수"
          helperText="비우면 제한하지 않습니다."
          value={draft.issueLimit}
          min={1}
          onChange={(issueLimit) => update({ issueLimit })}
        />
      </div>
      <PeriodField
        startsAt={draft.startsAt}
        endsAt={draft.endsAt}
        onChange={update}
      />
      <div className="space-y-1.5">
        <ProductPicker
          label="쓸 수 있는 상품"
          limit={500}
          selected={draft.productIds}
          onChange={(productIds) => update({ productIds })}
        />
        <p className="text-caption text-muted-foreground">
          고르지 않으면 모든 상품에 씁니다.
        </p>
      </div>
      <label className="flex items-center gap-2 text-body-sm">
        <Checkbox
          checked={draft.active}
          onCheckedChange={(active) => update({ active: active === true })}
        />
        나눠 주고 쓰게 하기
      </label>
    </EditorDialog>
  );
}

function NumberField({
  label,
  helperText,
  value,
  min,
  max,
  required,
  onChange,
}: {
  label: string;
  helperText?: string;
  value: number | null;
  min: number;
  max?: number;
  required?: boolean;
  onChange(value: number | null): void;
}) {
  return (
    <TextField label={label} helperText={helperText} required={required}>
      <Input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        value={value || (min === 0 ? "0" : "")}
        onChange={(event) =>
          onChange(event.target.value ? Number(event.target.value) : null)
        }
        required={required}
      />
    </TextField>
  );
}
