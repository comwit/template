import { z } from "zod";
import { entityId, imageSchema, type CouponView } from "@/lib/commerce";
import type { ImageAsset } from "@/lib/image";
import { contentBody, type ContentBlockView } from "./blocks";
import {
  newSlug,
  periodMessage,
  slugSchema,
  timeSchema,
  validPeriod,
  type Phase,
} from "./period";

/** 이벤트와 기획전. */
export const eventSchema = z
  .object({
    id: entityId.optional(),
    slug: slugSchema,
    title: z.string().trim().min(1, "제목을 적어주세요.").max(80),
    summary: z.string().trim().max(160).default(""),
    image: imageSchema,
    mobileImage: imageSchema.nullable().default(null),
    body: contentBody,
    couponId: entityId.nullable().default(null),
    startsAt: timeSchema,
    endsAt: timeSchema,
    status: z.enum(["draft", "published"]),
  })
  .refine(validPeriod, { path: ["endsAt"], message: periodMessage });
export type EventInput = z.infer<typeof eventSchema>;
/** 관리자가 쓰는 중인 글. 사진은 저장할 때까지 비어 있을 수 있다. */
export type EventDraft = Omit<EventInput, "image"> & {
  image: ImageAsset | null;
};
export const freshEvent = (): EventDraft => ({
  slug: newSlug("event"),
  title: "",
  summary: "",
  image: null,
  mobileImage: null,
  body: [],
  couponId: null,
  startsAt: null,
  endsAt: null,
  status: "draft",
});

export type EventCard = {
  slug: string;
  title: string;
  summary: string;
  image: ImageAsset;
  mobileImage: ImageAsset | null;
  phase: Phase;
  phaseLabel: string;
  periodLabel: string;
};
export type EventView = EventCard & {
  body: ContentBlockView[];
  coupon: CouponView | null;
};
export type EventRow = EventCard & {
  id: string;
  status: "draft" | "published" | "scheduled" | "open" | "ended";
  statusLabel: string;
};
