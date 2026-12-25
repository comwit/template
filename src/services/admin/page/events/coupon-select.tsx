"use client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/lib/components/ui/select";
import { TextField } from "@/lib/components/ui/text-field";
import { useAdminCoupons } from "@/services/admin/state/coupons";

/** 이벤트 본문 아래에서 나눠 줄 쿠폰. */
export function CouponSelect({
  value,
  onChange,
}: {
  value: string | null;
  onChange(value: string | null): void;
}) {
  const list = useAdminCoupons((s) =>
    s.list.load({
      filter: { search: "", status: "" },
      pageable: { page: 1, limit: 100 },
    }),
  );
  return (
    <TextField label="쿠폰 받기">
      <Select
        value={value ?? "none"}
        onValueChange={(next) => onChange(next === "none" ? null : next)}
      >
        <SelectTrigger className="w-full" aria-label="쿠폰 받기">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">쿠폰 없음</SelectItem>
          {list.data.items.map((coupon) => (
            <SelectItem key={coupon.id} value={coupon.id}>
              {coupon.name} · {coupon.statusLabel}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </TextField>
  );
}
