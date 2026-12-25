import { z } from "zod";
import { entityId, imageSchema } from "@/lib/commerce";
import type { ImageAsset } from "@/lib/image";
import { reviewFields, type ReviewField } from "@/lib/shop-info";

/** 리뷰에 함께 적는 업종 항목. 이름과 값은 shop-info.ts 의 `reviewFields` 에서 정한다. */
export type { ReviewField };
const fields: readonly ReviewField[] = reviewFields;

export const reviewAttributes = z
  .array(
    z.object({ name: z.string(), value: z.string().trim().min(1).max(40) }),
  )
  .max(10)
  .default([])
  .superRefine((values, ctx) => {
    if (new Set(values.map((item) => item.name)).size !== values.length)
      ctx.addIssue({
        code: "custom",
        message: "같은 항목을 두 번 적었습니다.",
      });
    for (const { name, value } of values) {
      const field = fields.find((item) => item.name === name);
      const number = Number(value);
      const valid = field?.options
        ? field.options.includes(value)
        : field &&
          Number.isFinite(number) &&
          number >= (field.min ?? 0) &&
          number <= (field.max ?? 1_000_000);
      if (!valid)
        ctx.addIssue({
          code: "custom",
          message: `${name} 항목을 확인해주세요.`,
        });
    }
  });
export const reviewSchema = z.object({
  orderItemId: entityId,
  rating: z.number().int().min(1, "별점을 골라주세요.").max(5),
  content: z.string().trim().min(5, "리뷰를 5자 이상 적어주세요.").max(2000),
  images: z.array(imageSchema).max(5).default([]),
  attributes: reviewAttributes,
});
export type ReviewInput = z.infer<typeof reviewSchema>;

export const reviewFilterSchema = z.object({
  photoOnly: z.boolean().default(false),
  /** `reviewFields` 의 항목 이름과, 고른 값이나 구간 이름. */
  field: z.string().max(40).default(""),
  value: z.string().max(40).default(""),
});
export type ReviewFilter = z.infer<typeof reviewFilterSchema>;
export const everyReview = (): ReviewFilter => ({
  photoOnly: false,
  field: "",
  value: "",
});
/** 걸러 볼 수 있는 항목과 고를 수 있는 값. */
export const reviewFilters = fields.flatMap(({ name, options, ranges }) => {
  const values = options ?? ranges?.map((range) => range.label);
  return values ? [{ name, values }] : [];
});
export const reviewRange = (name: string, label: string) =>
  fields
    .find((field) => field.name === name)
    ?.ranges?.find((range) => range.label === label);
/** 단위를 붙인 값. 예: 168cm */
export const attributeLabel = (name: string, value: string) =>
  value + (fields.find((field) => field.name === name)?.unit ?? "");

export type ReviewView = {
  id: string;
  productId: string;
  productName: string;
  author: string;
  rating: number;
  content: string;
  images: ImageAsset[];
  attributes: { name: string; value: string }[];
  optionLabel: string;
  dateLabel: string;
  reply: string | null;
};
export type ReviewSummary = {
  total: number;
  average: number;
  averageLabel: string;
  photos: number;
};
/** 주문 상세에서 상품마다 리뷰를 쓸 수 있는지. `mine` 은 이미 쓴 리뷰다. */
export type OrderReview = {
  orderItemId: string;
  writable: boolean;
  mine: Omit<ReviewInput, "orderItemId"> | null;
};
export type ReviewRow = ReviewView & {
  status: "visible" | "hidden";
  statusLabel: string;
  featured: boolean;
};
