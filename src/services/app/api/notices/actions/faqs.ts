"use server";
import { createAction } from "@/lib/utils";
import { commerceAction } from "@/server/commerce";
import { faqRepository } from "@/server/repository";
import type { FaqView } from "../types";
async function _faqs(): Promise<FaqView[]> {
  return commerceAction(async () => {
    const { items } = await faqRepository.findAll(
      { search: "", status: "" },
      { page: 1, limit: 100 },
      true,
    );
    return items.map(({ id, question, answer }) => ({ id, question, answer }));
  });
}
export const faqs = createAction(_faqs);
