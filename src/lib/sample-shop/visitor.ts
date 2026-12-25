import { formatMoney, type CartView, type OrderView } from "@/lib/commerce";
import type { CartAPI } from "@/services/app/api/cart";
import type { CustomerOrdersAPI } from "@/services/app/api/orders";
import type { UserAPI } from "@/services/app/api/user";
import { read, write } from "./browser";
import { sampleData } from "./catalog";
import { sampleCouponChoices, spendSampleCoupon } from "./content";

const SHIPPING_FEE = 3000;
const FREE_SHIPPING_FROM = 50000;
const CART = "sample-shop:cart";
const ORDERS = "sample-shop:orders";

/** 로그인 없이 쓰는 견본 손님. 장바구니와 주문 화면이 로그인한 손님과 같은 길로 열린다. */
export const sampleUser: UserAPI = {
  getMe: async () => ({
    id: "sample-shopper",
    name: "견본 손님",
    email: "sample@example.com",
    emailVerified: true,
    createdAt: new Date(0),
    updatedAt: new Date(0),
  }),
};

const quantities = () => read<Record<string, number>>(CART, {});

export const sampleCart: CartAPI = {
  async find(): Promise<CartView> {
    const saved = quantities();
    const items: CartView["items"] = sampleData.products.flatMap((product) =>
      product.skus
        .filter((sku) => saved[sku.id] > 0)
        .map((sku) => ({
          skuId: sku.id,
          productId: product.id,
          image:
            product.images.find(
              (image) =>
                image.url ===
                product.detail.swatches.find((swatch) =>
                  sku.options.some((option) => option.value === swatch.value),
                )?.image,
            ) ??
            product.images[0] ??
            null,
          name: product.name,
          optionLabel: sku.optionLabel,
          quantity: saved[sku.id],
          available: sku.available,
          unitPrice: sku.price,
          priceLabel: sku.priceLabel,
          purchasable: sku.available >= saved[sku.id],
        })),
    );
    const subtotal = items.reduce(
      (sum, line) => sum + line.unitPrice * line.quantity,
      0,
    );
    const shippingFee =
      items.length && subtotal < FREE_SHIPPING_FROM ? SHIPPING_FEE : 0;
    const total = subtotal + shippingFee;
    return {
      items,
      subtotal,
      shippingFee,
      total,
      totalLabel: formatMoney(total),
    };
  },
  async setQuantity(skuId, quantity) {
    const sku = sampleData.products
      .flatMap((product) => product.skus)
      .find((entry) => entry.id === skuId);
    if (!sku || !Number.isInteger(quantity) || quantity < 0)
      throw new Error("수량을 확인해 주세요.");
    if (quantity > sku.available)
      throw new Error(`한 번에 ${sku.available}개까지 담을 수 있어요.`);
    const { [skuId]: _previous, ...rest } = quantities();
    write(CART, quantity ? { ...rest, [skuId]: quantity } : rest);
  },
};

const savedOrders = () => read<OrderView[]>(ORDERS, []);

/** 결제와 배송이 없는 주문. 최근 10건만 이 브라우저에 남긴다. */
export const sampleOrders: CustomerOrdersAPI & {
  /** `couponId` 는 주문서에서 고른 받은 쿠폰이다. */
  place(couponId?: string | null): Promise<string>;
} = {
  async findAll(_filter, { page, limit }) {
    const orders = savedOrders();
    return {
      items: orders.slice((page - 1) * limit, page * limit),
      page,
      limit,
      total: orders.length,
      totalPages: Math.ceil(orders.length / limit),
    };
  },
  async find(id) {
    const order = savedOrders().find((entry) => entry.id === id);
    if (!order) throw new Error("주문을 찾을 수 없어요.");
    return order;
  },
  async cancel(id) {
    write(
      ORDERS,
      savedOrders().filter((order) => order.id !== id),
    );
  },
  async place(couponId) {
    const cart = await sampleCart.find();
    if (!cart.items.length || cart.items.some((line) => !line.purchasable))
      throw new Error("장바구니를 확인해 주세요.");
    const coupon = couponId
      ? sampleCouponChoices(cart.items, cart.shippingFee).find(
          (choice) => choice.id === couponId && !choice.reason,
        )
      : undefined;
    if (couponId && !coupon) throw new Error("쿠폰을 다시 골라 주세요.");
    const discount = coupon?.discount ?? 0;
    const total = cart.total - discount;
    const now = new Date();
    const id = `sample-${now.getTime()}`;
    const order: OrderView = {
      id,
      number: `견본-${String(now.getTime()).slice(-6)}`,
      customerEmail: "",
      status: "sample",
      statusLabel: "견본 주문",
      paymentStatus: "sample",
      paymentLabel: "결제 없음",
      fulfillmentStatus: "sample",
      fulfillmentLabel: "배송 없음",
      total,
      totalLabel: formatMoney(total),
      createdLabel: now.toLocaleDateString("ko-KR", {
        month: "long",
        day: "numeric",
      }),
      expiresLabel: "",
      subtotalLabel: formatMoney(cart.subtotal),
      discount,
      discountLabel: `-${formatMoney(discount)}`,
      couponName: coupon?.name ?? null,
      shippingFee: cart.shippingFee,
      shippingLabel: formatMoney(cart.shippingFee),
      address: {
        name: "",
        phone: "",
        postalCode: "",
        address: "견본 주문은 배송하지 않아요.",
        detail: "",
        memo: "",
      },
      items: cart.items.map((line) => ({
        id: line.skuId,
        skuId: line.skuId,
        name: line.name,
        skuCode: line.skuId,
        optionLabel: line.optionLabel,
        unitPrice: line.unitPrice,
        priceLabel: line.priceLabel,
        quantity: line.quantity,
        refundedQuantity: 0,
        refundableQuantity: 0,
        discount: 0,
        refundedAmount: 0,
        image: line.image,
      })),
      payment: null,
      refunds: [],
      shipment: null,
      history: [],
    };
    write(ORDERS, [order, ...savedOrders()].slice(0, 10));
    write(CART, {});
    if (coupon) spendSampleCoupon(coupon.id);
    return id;
  },
};
