import type { Metadata } from "next";
import type { ReactNode } from "react";
import ForcedLanguageProvider from "@/components/providers/ForcedLanguageProvider";

export const metadata: Metadata = {
  title: {
    default: "Raw Block (ES)",
    template: "%s | Raw Block",
  },
};

export default function SpanishRootLayout({ children }: { children: ReactNode }) {
  return (
    <ForcedLanguageProvider locale="es">
      <div lang="es">{children}</div>
    </ForcedLanguageProvider>
  );
}
