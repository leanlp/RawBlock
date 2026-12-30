import type { ReactNode } from "react";
import JsonLd from "@/components/seo/JsonLd";
import LocalizedSeoContentSection from "@/components/seo/LocalizedSeoContentSection";
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from "@/lib/seo";
import { getSeoPageContent } from "@/lib/seo/pageContent";

const seo = getSeoPageContent("graph");

export const metadata = buildPageMetadata({
  title: "Bitcoin Protocol Graph",
  description:
    "Explore the interactive Bitcoin protocol dependency graph mapping primitives, consensus rules, upgrades, vulnerabilities, attacks, and security assumptions.",
  path: "/graph",
  keywords: [
    "bitcoin knowledge graph",
    "bitcoin protocol dependencies",
    "bitcoin consensus architecture",
    "bitcoin security model",
  ],
});

export default function GraphLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Protocol Graph", path: "/graph" },
        ])}
      />
      <JsonLd data={faqJsonLd(seo.faqs)} />
      {children}
      <LocalizedSeoContentSection pageKey="graph" />
    </>
  );
}
