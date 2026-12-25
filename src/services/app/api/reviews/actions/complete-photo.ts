"use server";
import { z } from "zod";
import { createAction } from "@/lib/utils";
import { entityId } from "@/lib/commerce";
import type { ImageAsset } from "@/lib/image";
import { requireCustomer } from "@/server/auth";
import { commerceAction } from "@/server/commerce";
import { operationsRepository } from "@/server/repository";
const size = z.number().int().positive().max(10000);
async function _completePhoto(
  id: string,
  width: number,
  height: number,
  thumbId?: string,
): Promise<ImageAsset> {
  return commerceAction(async () => {
    const customer = await requireCustomer();
    return operationsRepository.completeUpload(
      customer.id,
      entityId.parse(id),
      size.parse(width),
      size.parse(height),
      entityId.optional().parse(thumbId),
    );
  });
}
export const completePhoto = createAction(_completePhoto);
