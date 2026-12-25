import type { ImageAsset } from "@/lib/image";
import type * as Types from "@/lib/commerce";
import type { PageRequest, Pageable } from "@/server/repository/types";
export type * from "@/lib/commerce";
export interface AdminCatalogAPI {
  findAll(
    filter: Types.ListFilter,
    pageable: PageRequest,
  ): Promise<Pageable<Types.ProductView>>;
  find(id: string): Promise<Types.ProductView>;
  save(request: Types.ProductInput): Promise<string>;
  archive(id: string): Promise<void>;
  categories(): Promise<Types.CategoryView[]>;
  saveCategory(request: Types.CategoryInput): Promise<string>;
  /** 고른 상품의 이름과 사진. 받은 순서대로다. */
  picked(ids: string[]): Promise<PickedProduct[]>;
}
export type PickedProduct = {
  id: string;
  name: string;
  image: ImageAsset | null;
  statusLabel: string;
};
