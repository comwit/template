"use client";
import { sampleShop } from "@/lib/shop-mode";
import { CheckoutSection } from "./checkout-section";
import { SampleCheckout } from "./sample-checkout";
export default function Checkout() {
  return sampleShop ? <SampleCheckout /> : <CheckoutSection />;
}
