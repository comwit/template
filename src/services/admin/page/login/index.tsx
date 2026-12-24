"use client";
import { sampleShop } from "@/lib/shop-mode";
import { ConnectGuide } from "./connect-guide";
import { LoginContent } from "./login-content";
export default function AdminLogin() {
  return sampleShop ? <ConnectGuide /> : <LoginContent />;
}
