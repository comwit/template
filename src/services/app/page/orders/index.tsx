"use client";
import Link from "next/link";
import { useOrders } from "@/services/app/state/orders";
import { Pager } from "@/lib/components/ui/pager";
export default function Orders() {
  const state = useOrders((s) => ({
    list: s.list.load({
      filter: s.filter,
      pageable: { page: s.page, limit: 20 },
    }),
    actions: s.actions,
  }));
  return (
    <main className="shop-section">
      <h1 className="shop-page-title">주문 내역</h1>
      {state.list.isError ? (
        <p role="alert">주문을 불러오지 못했습니다.</p>
      ) : state.list.isLoading ? (
        <p role="status">불러오는 중…</p>
      ) : (
        <>
          <ul className="shop-order-list">
            {state.list.data.items.map((order) => (
              <li key={order.id}>
                <Link href={`/account/orders/${order.id}`}>
                  <strong>{order.number}</strong>
                  <span>{order.createdLabel}</span>
                  <span>{order.statusLabel}</span>
                  <b>{order.totalLabel}</b>
                </Link>
              </li>
            ))}
          </ul>
          {state.list.data.items.length === 0 && <p>주문 내역이 없습니다.</p>}
          <Pager
            page={state.list.data.page}
            totalPages={state.list.data.totalPages}
            onChange={(page) => state.actions.setPage(page)}
          />
        </>
      )}
    </main>
  );
}
