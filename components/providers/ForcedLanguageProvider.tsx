"use client";

import { useEffect, type ReactNode } from "react";
import { LanguageProvider, type Locale } from "@/lib/i18n";

export default function ForcedLanguageProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return <LanguageProvider initialLocale={locale}>{children}</LanguageProvider>;
}
