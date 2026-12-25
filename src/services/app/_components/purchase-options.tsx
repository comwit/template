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

const swatchColor = (product: ProductView, sku: SkuView) =>
  product.detail.swatches.find(
    ({ value, color }) =>
      color && sku.options.some((option) => option.value === value),
  )?.color;

/** 옵션과 수량을 골라 담는다. 상품 상세와, 글 속에서 바로 담는 창이 함께 쓴다. */
export function PurchaseOptions({
  product,
  onSelect,
  onAdded,
}: {
  product: ProductView;
  onSelect?(sku: SkuView): void;
  /** 담은 뒤에 부른다. 바로 구매면 장바구니로 간다. */
  onAdded?(): void;
}) {
  const router = useRouter();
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
  const ready =
    sku &&
    sku.active &&
    !cart.busy &&
    quantity >= 1 &&
    quantity <= Math.min(99, sku.available);
  async function submit(buy: boolean) {
    if (!sku || !ready) return;
    if (await cart.actions.add(sku.id, quantity)) {
      setAdded(true);
      onAdded?.();
      if (buy) router.push("/cart");
    }
  }
  return (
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
            disabled={!ready}
            onClick={() => void submit(false)}
          >
            장바구니
          </Button>
          <Button disabled={!ready} onClick={() => void submit(true)}>
            구매하기
          </Button>
        </div>
      )}
    </div>
  );
}
