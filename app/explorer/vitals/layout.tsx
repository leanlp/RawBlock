import type { ReactNode } from "react";
import JsonLd from "@/components/seo/JsonLd";
import LocalizedSeoContentSection from "@/components/seo/LocalizedSeoContentSection";
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from "@/lib/seo";
import { getSeoPageContent } from "@/lib/seo/pageContent";

const seo = getSeoPageContent("vitals");

export const metadata = buildPageMetadata({
  title: "Protocol Vitals",
  description:
    "Monitor Bitcoin protocol vital signs including block height, hashrate, fee recommendations, and halving countdown with provenance badges.",
  path: "/explorer/vitals",
  keywords: ["bitcoin hashrate", "halving countdown", "bitcoin protocol vitals"],
});

export default function ExplorerVitalsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Explorer", path: "/explorer/mempool" },
          { name: "Protocol Vitals", path: "/explorer/vitals" },
        ])}
      />
      <JsonLd data={faqJsonLd(seo.faqs)} />
      {children}
      <LocalizedSeoContentSection pageKey="vitals" />
    </>
  );
}
