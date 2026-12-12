import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wipe",
  description: "Train memory, thinking, language, reaction time and mental arithmetic, and track your progress against your own Day One.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
