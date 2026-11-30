import type { Metadata } from "next";
import { LocaleProvider } from "@/components/locale-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Otaku Concert Setlist Builder | Fantasy Anison & Anime Live Setlists",
  description:
    "Speculate, build, and share fantasy setlists for upcoming Anime and Anison concerts in Japan.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased bg-zinc-950 text-zinc-50 selection:bg-pink-500/30 selection:text-pink-200">
        <LocaleProvider>{children}</LocaleProvider>
      </body>
    </html>
  );
}
