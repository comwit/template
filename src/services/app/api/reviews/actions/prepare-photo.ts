"use server";
import { z } from "zod";
import { createAction } from "@/lib/utils";
import { entityId } from "@/lib/commerce";
import { requireCustomer } from "@/server/auth";
import { commerceAction } from "@/server/commerce";
import { operationsRepository, reviewRepository } from "@/server/repository";
import type { PhotoTicket } from "../types";
async function _preparePhoto(
  orderItemId: string,
  contentType: string,
): Promise<PhotoTicket> {
  return commerceAction(async () => {
    const customer = await requireCustomer();
    await reviewRepository.ensureWritable(
      entityId.parse(orderItemId),
      customer.id,
    );
    const { id, url, method, headers } =
      await operationsRepository.prepareUpload(
        customer.id,
        z.enum(["image/webp", "image/jpeg", "image/png"]).parse(contentType),
      );
    return { id, url, method, headers };
  });
}
export const preparePhoto = createAction(_preparePhoto);
