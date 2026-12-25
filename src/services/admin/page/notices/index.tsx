"use client";
import { useState } from "react";
import { SegmentedControl } from "@/lib/components/ui/segmented-control";
import { FaqList } from "./faq-list";
import { NoticeList } from "./notice-list";

export default function NoticesPage() {
  const [tab, setTab] = useState("notices");
  return (
    <>
      <div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6">
        <SegmentedControl
          aria-label="보기"
          value={tab}
          onValueChange={setTab}
          options={[
            { value: "notices", label: "공지" },
            { value: "faqs", label: "자주 묻는 것" },
          ]}
        />
      </div>
      {tab === "notices" ? <NoticeList /> : <FaqList />}
    </>
  );
}
