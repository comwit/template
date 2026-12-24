"use server";
import { createAction } from "@/lib/utils";
import {
  storefrontRepository,
  catalogRepository,
  CommerceError,
} from "@/server/repository";
import {
  storefrontSchema,
  emptyStorefront,
  type StorefrontView,
} from "@/lib/storefront";
import {
  commerceAction,
  presentCategory,
  presentProduct,
} from "@/server/commerce";
import { config } from "@/server/config";
async function _find(): Promise<StorefrontView> {
  return commerceAction(async () => {
    const raw = await storefrontRepository.find();
    const content = raw
      ? storefrontSchema.parse(JSON.parse(raw))
      : emptyStorefront();
    const collections = await Promise.all(
      content.collections.map(async (section) => ({
        title: section.title,
        image: section.image,
        products: (
          await Promise.all(
            [...new Set(section.productIds)].map(async (id) => {
              try {
                return presentProduct(
                  await catalogRepository.findById(id, true),
                );
              } catch (error) {
                if (
                  error instanceof CommerceError &&
                  error.code === "NOT_FOUND"
                )
                  return null;
                throw error;
              }
            }),
          )
        ).filter((product) => product !== null),
      })),
    );
    return {
      name: config.SHOP_NAME,
      banners: content.banners.filter((banner) => banner.enabled),
      collections: collections.filter((section) => section.products.length > 0),
      categories: (await catalogRepository.findCategories()).map(
        presentCategory,
      ),
    };
  });
}
export const find = createAction(_find);
