import { z } from "zod";
import { entityId, imageSchema } from "@/lib/commerce";
import type { ImageAsset } from "@/lib/image";
import { contentBody, type ContentBlockView } from "./blocks";
import { newSlug, slugSchema, timeSchema } from "./period";

/** 매거진. `publishedAt` 을 앞날로 두면 그때 공개한다. */
export const articleSchema = z.object({
  id: entityId.optional(),
  slug: slugSchema,
  title: z.string().trim().min(1, "제목을 적어주세요.").max(80),
  summary: z.string().trim().max(160).default(""),
  image: imageSchema,
  body: contentBody,
  status: z.enum(["draft", "published"]),
  publishedAt: timeSchema,
});
export type ArticleInput = z.infer<typeof articleSchema>;
export type ArticleDraft = Omit<ArticleInput, "image"> & {
  image: ImageAsset | null;
};
export const freshArticle = (): ArticleDraft => ({
  slug: newSlug("story"),
  title: "",
  summary: "",
  image: null,
  body: [],
  status: "draft",
  publishedAt: null,
});

export type ArticleCard = {
  slug: string;
  title: string;
  summary: string;
  image: ImageAsset;
  dateLabel: string;
};
export type ArticleView = ArticleCard & { body: ContentBlockView[] };
export type ArticleRow = ArticleCard & {
  id: string;
  status: "draft" | "scheduled" | "published";
  statusLabel: string;
};
