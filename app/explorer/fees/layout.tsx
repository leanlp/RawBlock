import type { ReactNode } from "react";
import JsonLd from "@/components/seo/JsonLd";
import LocalizedSeoContentSection from "@/components/seo/LocalizedSeoContentSection";
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from "@/lib/seo";
import { getSeoPageContent } from "@/lib/seo/pageContent";

const seo = getSeoPageContent("fees");

export const metadata = buildPageMetadata({
  title: "Fee Market Intelligence",
  description:
    "Monitor Bitcoin fee recommendations and 24-hour fee trend data with source-aware summaries for economy, standard, and express confirmation targets.",
  path: "/explorer/fees",
  keywords: ["bitcoin fees", "sat/vB", "mempool fee market", "fee estimator"],
});

export default function ExplorerFeesLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Explorer", path: "/explorer/mempool" },
          { name: "Fee Market Intelligence", path: "/explorer/fees" },
        ])}
      />
      <JsonLd data={faqJsonLd(seo.faqs)} />
      {children}
      <LocalizedSeoContentSection pageKey="fees" />
    </>
  );
}
