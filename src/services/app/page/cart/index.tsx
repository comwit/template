"use client";
import Link from "next/link";
import { useCart } from "@/services/app/state/cart";
import { useUser } from "@/services/app/state/user";
import { AppScreen } from "@/lib/components/ui/app-screen";
import { Button } from "@/lib/components/ui/button";
import { Input } from "@/lib/components/ui/input";
import { Alert } from "@/lib/components/ui/alert";
export default function Cart() {
  const me = useUser((s) => s.me.data);
  return (
    <AppScreen bar="tab" title="장바구니">
      <main className="shop-section">
        <h1 className="shop-page-title">장바구니</h1>
        {me ? (
          <CartItems userId={me.id} />
        ) : (
          <Button asChild>
            <Link href="/login">로그인하고 장바구니 보기</Link>
          </Button>
        )}
      </main>
    </AppScreen>
  );
}
function CartItems({ userId }: { userId: string }) {
  const state = useCart((s) => ({
    cart: s.cart.load(userId),
    error: s.error,
    busy: s.isSaving,
    actions: s.actions,
  }));
  const cart = state.cart.data;
  if (state.cart.isError)
    return (
      <Alert tone="destructive">
        장바구니를 불러오지 못했습니다.
        <Button onClick={() => void state.actions.refresh()}>다시 시도</Button>
      </Alert>
    );
  if (!cart) return <p role="status">장바구니를 불러오는 중…</p>;
  return (
    <>
      {state.error && <Alert tone="destructive">{state.error}</Alert>}
      {cart.items.length === 0 ? (
        <div className="shop-empty">
          <p>장바구니가 비어 있어요.</p>
          <Button asChild>
            <Link href="/products">상품 둘러보기</Link>
          </Button>
        </div>
      ) : (
        <>
          <ul className="shop-cart-list">
            {cart.items.map((item) => (
              <li key={item.skuId}>
                {item.image && (
                  <Link href={`/products/${item.productId}`}>
                    <img
                      src={item.image.thumb ?? item.image.url}
                      width={item.image.width}
                      height={item.image.height}
                      alt=""
                    />
                  </Link>
                )}
                <div>
                  <h2>
                    <Link href={`/products/${item.productId}`}>
                      {item.name}
                    </Link>
                  </h2>
                  <p>{item.optionLabel}</p>
                  <strong>{item.priceLabel}</strong>
                  {!item.purchasable && (
                    <p className="text-destructive">품절 또는 구매 불가</p>
                  )}
                </div>
                <Input
                  aria-label={`${item.name} 수량`}
                  type="number"
                  min={1}
                  max={Math.min(99, item.available)}
                  value={item.quantity}
                  disabled={state.busy}
                  onChange={(event) => {
                    const quantity = Number(event.target.value);
                    if (
                      Number.isInteger(quantity) &&
                      quantity >= 1 &&
                      quantity <= Math.min(99, item.available)
                    )
                      void state.actions.setQuantity(item.skuId, quantity);
                  }}
                />
                <Button
                  variant="ghost"
                  disabled={state.busy}
                  onClick={() => void state.actions.setQuantity(item.skuId, 0)}
                >
                  삭제
                </Button>
              </li>
            ))}
          </ul>
          <div className="shop-cart-total">
            <strong>총 {cart.totalLabel}</strong>
            {state.busy || cart.items.some((item) => !item.purchasable) ? (
              <Button disabled>주문하기</Button>
            ) : (
              <Button asChild>
                <Link href="/checkout">주문하기</Link>
              </Button>
            )}
          </div>
        </>
      )}
    </>
  );
}
