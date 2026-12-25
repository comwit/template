"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { Pager } from "@/lib/components/ui/pager";
import { useNotices } from "@/services/app/state/notices";

export default function Notices() {
  return (
    <main className="shop-section shop-narrow">
      <h1 className="shop-page-title">공지</h1>
      <Suspense fallback={<p role="status">불러오는 중…</p>}>
        <NoticeList />
      </Suspense>
    </main>
  );
}

function NoticeList() {
  const [page, setPage] = useState(1);
  const list = useNotices((s) => s.list.suspend(page));
  if (list.isError) return <p role="alert">{list.error}</p>;
  if (!list.data.items.length)
    return <p className="shop-empty">아직 올린 공지가 없어요.</p>;
  return (
    <>
      <div className="shop-rows">
        {list.data.items.map((notice) => (
          <Link key={notice.id} href={"/notices/" + notice.id}>
            <span>
              {notice.pinned && <b>중요</b>}
              {notice.title}
            </span>
            <small>{notice.dateLabel}</small>
          </Link>
        ))}
      </div>
      <Pager page={page} totalPages={list.data.totalPages} onChange={setPage} />
    </>
  );
}
