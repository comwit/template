"use client";
import { useState } from "react";
import Link from "next/link";
import type { ProductView, SkuView } from "@/lib/commerce";
import { PurchaseOptions } from "@/services/app/_components/purchase-options";
import { Button } from "@/lib/components/ui/button";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetHeader,
  BottomSheetTitle,
} from "@/lib/components/ui/bottom-sheet";
export function Purchase({
  product,
  mobile,
  onSelect,
}: {
  product: ProductView;
  mobile: boolean;
  onSelect?(sku: SkuView): void;
}) {
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState(false);
  const canBuy = product.skus.some((item) => item.active && item.available > 0);
  if (!mobile) return <PurchaseOptions product={product} onSelect={onSelect} />;
  return (
    <>
      {added && (
        <p role="status">
          장바구니에 담았어요. <Link href="/cart">장바구니 보기</Link>
        </p>
      )}
      <div className="shop-buy-bar">
        <span>{product.priceLabel}</span>
        <Button
          disabled={!canBuy}
          onClick={() => {
            setAdded(false);
            setOpen(true);
          }}
        >
          {canBuy ? "옵션 선택" : "품절"}
        </Button>
      </div>
      <BottomSheet open={open} onOpenChange={setOpen}>
        <BottomSheetContent>
          <BottomSheetHeader>
            <BottomSheetTitle>{product.name}</BottomSheetTitle>
          </BottomSheetHeader>
          <div className="min-h-0 overflow-y-auto px-5 pb-6">
            <PurchaseOptions
              product={product}
              onSelect={onSelect}
              onAdded={() => {
                setAdded(true);
                setOpen(false);
              }}
            />
          </div>
        </BottomSheetContent>
      </BottomSheet>
    </>
  );
}
