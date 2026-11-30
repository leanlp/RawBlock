import type { ReactNode } from "react";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = {
  ...buildPageMetadata({
    title: "Network Monitor Paused",
    description:
      "The local peer map is paused. Find public Bitcoin network metrics in Protocol Vitals.",
    path: "/explorer/network",
  }),
  robots: { index: false, follow: true },
};

export default function ExplorerNetworkLayout({ children }: { children: ReactNode }) {
  return children;
}

