import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";

/** Montserrat (SIL Open Font License), served with the site. */
const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat", display: "swap" });

export const metadata: Metadata = {
  title: "Wipe",
  description: "Train memory, thinking, language, reaction time, mental arithmetic and typing, and track your own progress over time.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${montserrat.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
