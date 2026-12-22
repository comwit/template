import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

/** Shared by public login and the protected console; never mount console UI here. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
