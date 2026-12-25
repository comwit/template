import { resolveActions } from "@/lib/utils";
import { choices } from "./actions/choices";
import { claim } from "./actions/claim";
import { mine } from "./actions/mine";
import { offers } from "./actions/offers";
export * from "./types";
export const coupons = resolveActions({ choices, claim, mine, offers });
