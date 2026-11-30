import type { ReactNode } from "react";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = {
  ...buildPageMetadata({
    title: "Node Terminal Paused",
    description:
      "Live Bitcoin Core RPC is paused. The Transaction Decoder remains available.",
    path: "/explorer/rpc",
  }),
  robots: { index: false, follow: true },
};

export default function ExplorerRpcLayout({ children }: { children: ReactNode }) {
  return children;
}

