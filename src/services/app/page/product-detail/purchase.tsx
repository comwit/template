"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { ProductView, SkuView } from "@/lib/commerce";
import { useCart } from "@/services/app/state/cart";
import { useUser } from "@/services/app/state/user";
import { Button } from "@/lib/components/ui/button";
import { Input } from "@/lib/components/ui/input";
import { Alert } from "@/lib/components/ui/alert";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetHeader,
  BottomSheetTitle,
} from "@/lib/components/ui/bottom-sheet";
const swatchColor = (product: ProductView, sku: SkuView) =>
  product.detail.swatches.find(
    ({ value, color }) =>
      color && sku.options.some((option) => option.value === value),
  )?.color;
export function Purchase({
  product,
  mobile,
  onSelect,
}: {
  product: ProductView;
  mobile: boolean;
  onSelect?(sku: SkuView): void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [skuId, setSkuId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const cart = useCart((s) => ({
    busy: s.isSaving,
    error: s.error,
    actions: s.actions,
  }));
  const me = useUser((s) => s.me.data);
  const sku = product.skus.find((item) => item.id === skuId);
  const canBuy = product.skus.some((item) => item.active && item.available > 0);
  async function submit(buy: boolean) {
    if (
      !sku ||
      cart.busy ||
      quantity < 1 ||
      quantity > Math.min(99, sku.available)
    )
      return;
    if (await cart.actions.add(sku.id, quantity)) {
      setAdded(true);
      setOpen(false);
      if (buy) router.push("/cart");
    }
  }
  const options = (
    <div className="shop-options">
      <fieldset disabled={cart.busy}>
        <legend>상품 옵션</legend>
        <div className="flex flex-wrap gap-2">
          {product.skus.map((item) => (
            <Button
              key={item.id}
              variant={skuId === item.id ? "default" : "outline"}
              aria-pressed={skuId === item.id}
              disabled={!item.active || item.available < 1}
              onClick={() => {
                setSkuId(item.id);
                setQuantity(1);
                setAdded(false);
                onSelect?.(item);
              }}
            >
              {swatchColor(product, item) && (
                <span
                  aria-hidden="true"
                  className="size-4 rounded-full border border-border"
                  style={{ background: swatchColor(product, item) }}
                />
              )}
              {item.optionLabel || item.code} · {item.priceLabel}
              {!item.active || item.available < 1 ? " · 품절" : ""}
            </Button>
          ))}
        </div>
        <label className="block mt-5">
          수량
          <Input
            type="number"
            value={quantity}
            min={1}
            max={sku ? Math.min(99, sku.available) : 1}
            disabled={!sku}
            onChange={(event) => setQuantity(Number(event.target.value))}
          />
        </label>
      </fieldset>
      {cart.error && <Alert tone="destructive">{cart.error}</Alert>}
      {added && (
        <p role="status">
          장바구니에 담았어요. <Link href="/cart">장바구니 보기</Link>
        </p>
      )}
      {!me ? (
        <Button asChild>
          <Link href="/login">로그인하고 구매하기</Link>
        </Button>
      ) : (
        <div className="shop-purchase-actions">
          <Button
            variant="outline"
            disabled={
              !sku ||
              !sku.active ||
              cart.busy ||
              quantity < 1 ||
              quantity > Math.min(99, sku.available)
            }
            onClick={() => void submit(false)}
          >
            장바구니
          </Button>
          <Button
            disabled={
              !sku ||
              !sku.active ||
              cart.busy ||
              quantity < 1 ||
              quantity > Math.min(99, sku.available)
            }
            onClick={() => void submit(true)}
          >
            구매하기
          </Button>
        </div>
      )}
    </div>
  );
  return mobile ? (
    <>
      {added && (
        <p role="status">
          장바구니에 담았어요. <Link href="/cart">장바구니 보기</Link>
        </p>
      )}
      <div className="shop-buy-bar">
        <span>{product.priceLabel}</span>
        <Button disabled={!canBuy} onClick={() => setOpen(true)}>
          {canBuy ? "옵션 선택" : "품절"}
        </Button>
      </div>
      <BottomSheet open={open} onOpenChange={setOpen}>
        <BottomSheetContent>
          <BottomSheetHeader>
            <BottomSheetTitle>{product.name}</BottomSheetTitle>
          </BottomSheetHeader>
          <div className="min-h-0 overflow-y-auto px-5 pb-6">{options}</div>
        </BottomSheetContent>
      </BottomSheet>
    </>
  ) : (
    options
  );
}
