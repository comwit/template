"use client";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/lib/components/ui/button";
import { Input } from "@/lib/components/ui/input";
import { sampleShop } from "@/lib/shop-mode";
import {
  CouponText,
  CouponTicket,
} from "@/services/app/_components/coupon-ticket";
import { useCoupons } from "@/services/app/state/coupons";
import { useUser } from "@/services/app/state/user";

export default function Coupons() {
  const member = useUser((s) => s.me.data);
  return (
    <main className="shop-section shop-narrow space-y-8">
      <h1 className="shop-page-title !mb-0">쿠폰</h1>
      {sampleShop || member ? (
        <CodeForm />
      ) : (
        <Button asChild>
          <Link href="/login">로그인하고 받기</Link>
        </Button>
      )}
      <Offers mine={sampleShop || Boolean(member)} />
    </main>
  );
}

function Offers({ mine }: { mine: boolean }) {
  const coupons = useCoupons((s) => ({
    offers: s.offers.load(),
    claims: mine ? s.mine.load() : s.mine,
  }));
  const { offers, claims } = coupons;
  if (offers.isError || claims.isError)
    return <p role="alert">쿠폰을 불러오지 못했어요.</p>;
  if (offers.isLoading || claims.isLoading)
    return <p role="status">불러오는 중…</p>;
  const open = offers.data.filter((coupon) => coupon.claimable);
  return (
    <>
      <section className="space-y-3">
        <h2 className="text-title-md">받을 수 있는 쿠폰</h2>
        {open.length ? (
          open.map((coupon) => <CouponTicket key={coupon.id} coupon={coupon} />)
        ) : (
          <p className="text-muted-foreground">
            지금 새로 받을 수 있는 쿠폰이 없어요.
          </p>
        )}
      </section>
      <section className="space-y-3">
        <h2 className="text-title-md">내 쿠폰</h2>
        {claims.data.length ? (
          claims.data.map((claim) => (
            <div
              key={claim.id}
              className="shop-ticket"
              data-off={!claim.usable || undefined}
            >
              <CouponText coupon={claim} />
              <span>{claim.stateLabel}</span>
            </div>
          ))
        ) : (
          <p className="text-muted-foreground">받은 쿠폰이 없어요.</p>
        )}
      </section>
    </>
  );
}

function CodeForm() {
  const [code, setCode] = useState("");
  const coupons = useCoupons((s) => ({
    busy: s.isSaving,
    actions: s.actions,
  }));
  return (
    <form
      className="flex gap-2"
      onSubmit={async (event) => {
        event.preventDefault();
        if (await coupons.actions.claim({ code })) setCode("");
      }}
    >
      <Input
        aria-label="쿠폰 코드"
        placeholder="쿠폰 코드"
        value={code}
        maxLength={40}
        autoCapitalize="characters"
        onChange={(event) => setCode(event.target.value)}
      />
      <Button
        type="submit"
        variant="outline"
        disabled={coupons.busy || !code.trim()}
      >
        받기
      </Button>
    </form>
  );
}
