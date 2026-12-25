import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { DetailScreen } from "@/lib/components/ui/app-screen";
import { sampleArticles } from "@/lib/sample-shop";
import { sampleShop } from "@/lib/shop-mode";
import { articles } from "@/services/app/api/articles";
import { ArticleDetailRoute } from "@/services/app/page/article-detail";

type Params = Promise<{ slug: string }>;

// 공개하지 않았거나 없는 글은 검색에 나오지 않게 한다. 본문은 화면이 주소를 읽어 부른다.
// seo-optimize 스킬이 buildMetadata 로 확장한다.
export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug } = await params;
  await connection();
  const found = await (sampleShop ? sampleArticles : articles).find(slug);
  if (!found)
    return { title: "매거진", robots: { index: false, follow: false } };
  const { url, width, height } = found.image;
  const description = found.summary || undefined;
  return {
    title: found.title,
    description,
    openGraph: {
      title: found.title,
      description,
      images: [{ url, width, height }],
    },
  };
}

export default function Page() {
  return (
    <DetailScreen fallback="/magazine" title="매거진">
      <Suspense fallback={<div className="min-h-dvh" role="status" />}>
        <ArticleDetailRoute />
      </Suspense>
      {/* 동적 표시. metadata 는 요청 시점에 만들고 본문은 정적으로 남긴다. */}
      <Suspense>
        <Connection />
      </Suspense>
    </DetailScreen>
  );
}

async function Connection() {
  await connection();
  return null;
}
