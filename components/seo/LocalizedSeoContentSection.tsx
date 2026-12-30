"use client";

import SeoContentSection from "@/components/seo/SeoContentSection";
import { useTranslation } from "@/lib/i18n";
import type { SeoPageKey } from "@/lib/seo/pageContent";

type LocalizedSeoContentSectionProps = {
  pageKey: SeoPageKey;
  className?: string;
};

export default function LocalizedSeoContentSection({
  pageKey,
  className,
}: LocalizedSeoContentSectionProps) {
  const { locale } = useTranslation();
  return <SeoContentSection pageKey={pageKey} locale={locale} className={className} />;
}
