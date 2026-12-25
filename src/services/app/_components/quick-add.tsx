"use client";
import { useState } from "react";
import { useMobile } from "@comwit/ui";
import type { ProductView } from "@/lib/commerce";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetHeader,
  BottomSheetTitle,
} from "@/lib/components/ui/bottom-sheet";
import { Button } from "@/lib/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/lib/components/ui/dialog";
import { ProductCard } from "./product-card";
import { PurchaseOptions } from "./purchase-options";

/** 보던 글을 떠나지 않고 옵션을 골라 담는 창. 옵션은 상품 상세와 같은 부품이다. */
function QuickAdd({ product }: { product: ProductView }) {
  const { isMobile } = useMobile();
  const [open, setOpen] = useState(false);
  const onSale = product.skus.some((sku) => sku.active && sku.available > 0);
  const options = <PurchaseOptions product={product} />;
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="mt-3 w-full"
        aria-label={`${product.name} 담기`}
        disabled={!onSale}
        onClick={() => setOpen(true)}
      >
        {onSale ? "담기" : "품절"}
      </Button>
      {isMobile ? (
        <BottomSheet open={open} onOpenChange={setOpen}>
          <BottomSheetContent glassVariant="frosted">
            <BottomSheetHeader>
              <BottomSheetTitle>{product.name}</BottomSheetTitle>
            </BottomSheetHeader>
            <div className="min-h-0 overflow-y-auto px-5 pb-6">{options}</div>
          </BottomSheetContent>
        </BottomSheet>
      ) : (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent aria-describedby={undefined} glassVariant="frosted">
            <DialogHeader>
              <DialogTitle>{product.name}</DialogTitle>
            </DialogHeader>
            {options}
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

/** 글 속 상품. 그 자리에서 담는다. */
export function AddableGrid({ products }: { products: ProductView[] }) {
  return (
    <ul className="shop-product-grid">
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} />
          <QuickAdd product={product} />
        </li>
      ))}
    </ul>
  );
}
