import { z } from "zod";
import { entityId } from "@/lib/commerce";
import { timeSchema } from "./period";

export const noticeSchema = z.object({
  id: entityId.optional(),
  title: z.string().trim().min(1, "제목을 적어주세요.").max(120),
  content: z.string().trim().max(20_000).default(""),
  pinned: z.boolean().default(false),
  status: z.enum(["draft", "published"]),
  publishedAt: timeSchema,
});
export type NoticeInput = z.infer<typeof noticeSchema>;
export const freshNotice = (): NoticeInput => ({
  title: "",
  content: "",
  pinned: false,
  status: "draft",
  publishedAt: null,
});
export const faqSchema = z.object({
  id: entityId.optional(),
  question: z.string().trim().min(1, "질문을 적어주세요.").max(160),
  answer: z.string().trim().max(5000).default(""),
  position: z.number().int().min(0).max(9999).default(0),
  status: z.enum(["draft", "published"]),
});
export type FaqInput = z.infer<typeof faqSchema>;
export const freshFaq = (): FaqInput => ({
  question: "",
  answer: "",
  position: 0,
  status: "published",
});

export type NoticeCard = {
  id: string;
  title: string;
  pinned: boolean;
  dateLabel: string;
};
export type NoticeView = NoticeCard & { content: string };
export type NoticeRow = NoticeCard & {
  status: "draft" | "scheduled" | "published";
  statusLabel: string;
};
export type FaqView = { id: string; question: string; answer: string };
export type FaqRow = FaqView & {
  position: number;
  status: "draft" | "published";
  statusLabel: string;
};
