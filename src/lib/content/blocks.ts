import { z } from "zod";
import { entityId, imageSchema, type ProductView } from "@/lib/commerce";
import type { ImageAsset } from "@/lib/image";

/** 이벤트와 매거진의 본문. 위에서부터 이어진다. */
export const contentBlockSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("text"),
    markdown: z.string().trim().max(20_000),
  }),
  z.object({
    type: z.literal("image"),
    image: imageSchema,
    alt: z.string().trim().max(160).default(""),
    caption: z.string().trim().max(160).optional(),
  }),
  z.object({
    type: z.literal("products"),
    title: z.string().trim().max(80).optional(),
    productIds: z.array(entityId).max(24),
  }),
]);
export const contentBody = z.array(contentBlockSchema).max(40).default([]);
export type ContentBlock = z.infer<typeof contentBlockSchema>;

/** 손님 화면에 나오는 본문. 상품은 판매 중인 것만 채워져 있다. */
export type ContentBlockView =
  | { type: "text"; markdown: string }
  | { type: "image"; image: ImageAsset; alt: string; caption?: string }
  | { type: "products"; title?: string; products: ProductView[] };

export const blockProductIds = (blocks: ContentBlock[]) => [
  ...new Set(
    blocks.flatMap((block) =>
      block.type === "products" ? block.productIds : [],
    ),
  ),
];
export const blockImages = (blocks: ContentBlock[]) =>
  blocks.flatMap((block) => (block.type === "image" ? [block.image] : []));

/** 상품 번호를 상품으로 바꾸고, 보여 줄 것이 없는 칸은 뺀다. */
export function viewBlocks(
  blocks: ContentBlock[],
  products: ReadonlyMap<string, ProductView>,
): ContentBlockView[] {
  return blocks.flatMap((block): ContentBlockView[] => {
    if (block.type === "text") return block.markdown ? [block] : [];
    if (block.type === "image") return [block];
    const found = [...new Set(block.productIds)].flatMap(
      (id) => products.get(id) ?? [],
    );
    return found.length
      ? [{ type: "products", title: block.title, products: found }]
      : [];
  });
}
