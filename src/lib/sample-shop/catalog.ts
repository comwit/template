import {
  formatMoney,
  formatOptions,
  formatPriceRange,
  type CategoryView,
  type ProductView,
  type SkuOption,
} from "@/lib/commerce";
import type { ImageAsset } from "@/lib/image";
import { shopInfo } from "@/lib/shop-info";
import type { StorefrontView } from "@/lib/storefront";
import type { CatalogAPI } from "@/services/app/api/catalog";
import type { StorefrontAPI } from "@/services/app/api/storefront";
import { sampleContentApis, sampleHomeContent } from "./content";
import {
  banners,
  categories as groups,
  detailNotice,
  items,
  pictureSizes,
  sections,
  type SampleItem,
} from "./items";

const STOCK = 20;
const address = (file: string) => `/sample/${file}`;
function picture(file: string): ImageAsset {
  const [width, height] = pictureSizes[file] ?? [1000, 1000];
  return { url: address(file), width, height };
}

const categories: CategoryView[] = groups.map(({ id, name, image }) => ({
  id,
  slug: id,
  name,
  image: picture(image),
}));

/** 옵션마다 값을 모두 곱한다. 옵션이 없으면 빈 조합 하나다. */
const combine = (options: SampleItem["options"] = []) =>
  options.reduce<SkuOption[][]>(
    (rows, { name, values }) =>
      rows.flatMap((row) => values.map((value) => [...row, { name, value }])),
    [[]],
  );

const products: ProductView[] = items.map((item) => {
  const skus = combine(item.options).map((options, index) => {
    const key = options.map((option) => option.value).join("/");
    const available = item.soldOut?.includes(key) ? 0 : STOCK;
    return {
      id: `${item.id}-${index + 1}`,
      code: `${item.id}-${index + 1}`,
      options,
      optionLabel: formatOptions(options),
      price: item.price,
      priceLabel: formatMoney(item.price),
      onHand: available,
      reserved: 0,
      available,
      active: true,
    };
  });
  return {
    id: item.id,
    slug: item.id,
    name: item.name,
    description: item.description,
    categoryId: item.category,
    status: "active",
    statusLabel: "판매 중",
    images: item.images.map(picture),
    detail: {
      scenes: (item.scenes ?? []).map((scene) => ({
        ...scene,
        image: picture(scene.image),
      })),
      swatches: (item.swatches ?? []).map(({ image, ...swatch }) => ({
        ...swatch,
        ...(image ? { image: address(image) } : {}),
      })),
      facts: (item.facts ?? []).map(([name, value]) => ({ name, value })),
      table: item.table ?? { title: "", columns: [], rows: [] },
      notice: detailNotice,
    },
    skus,
    priceLabel: formatPriceRange(skus.map((sku) => sku.price)),
    createdLabel: "",
  };
});
const productById = new Map(products.map((product) => [product.id, product]));

/** 이벤트 기간과 띠 안내가 오늘에 맞게 나오도록 부를 때마다 만든다. */
const home = (): StorefrontView => {
  const { sections: content, ...shown } = sampleHomeContent();
  return {
    name: shopInfo.name,
    categories,
    banners: banners.map(
      ({ image, title, text, color, category, product }) => ({
        image: picture(image),
        alt: title,
        title,
        text,
        color,
        href: category
          ? `/products?category=${category}`
          : product
            ? `/products/${product}`
            : "/products",
        enabled: true,
      }),
    ),
    // 실제 상점이 구역을 정하기 전과 같은 순서: 배너, 카테고리, 진열, 새 상품, 이벤트와 매거진.
    sections: [
      { type: "banners" },
      { type: "categories" },
      ...sections.map(({ title, image, items }) => ({
        type: "products" as const,
        source: "manual" as const,
        title,
        ...(image ? { image: picture(image) } : {}),
        products: items.flatMap((id) => productById.get(id) ?? []),
      })),
      {
        type: "products",
        source: "new",
        title: "",
        products: products.slice(0, 8),
      },
      ...content,
    ],
    ...shown,
  };
};

/** 화면, 테스트, 스토리, `pnpm seed:catalog` 가 함께 쓰는 견본 내용. */
export const sampleData = {
  products,
  categories,
  get home() {
    return home();
  },
};

export const sampleStorefront: StorefrontAPI = {
  find: async () => structuredClone(home()),
};
export const { events: sampleEvents, articles: sampleArticles } =
  sampleContentApis(productById);

const compact = (text: string) =>
  text.normalize("NFC").replaceAll(/\s/g, "").toLowerCase();

export const sampleCatalog: CatalogAPI = {
  find: async (id) => structuredClone(productById.get(id) ?? null),
  categories: async () => structuredClone(categories),
  async findAll(filter, { page, limit }) {
    const search = compact(filter.search);
    const found = products.filter(
      (product) =>
        (!filter.categoryId || product.categoryId === filter.categoryId) &&
        compact(product.name).includes(search),
    );
    return {
      items: structuredClone(found.slice((page - 1) * limit, page * limit)),
      page,
      limit,
      total: found.length,
      totalPages: Math.ceil(found.length / limit),
    };
  },
};
