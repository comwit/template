"use server";
import { createAction } from "@/lib/utils";
import { commerceAction } from "@/server/commerce";
import { requireCustomer } from "@/server/auth";
import { getWidgetConfiguration } from "@/server/payments";
import type { WidgetSettings } from "../types";
async function _widget(): Promise<WidgetSettings | null> {
  return commerceAction(async () => {
    const actor = await requireCustomer();
    const setup = getWidgetConfiguration();
    return setup ? { ...setup, customerKey: actor.id } : null;
  });
}
export const widget = createAction(_widget);
