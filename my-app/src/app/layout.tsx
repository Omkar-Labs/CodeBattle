import type { Metadata } from "next";
import { Barlow_Condensed, Inter, Source_Code_Pro } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { QueryProvider } from "@/components/providers/query-provider";
import { Navbar } from "@/components/navbar";

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-barlow-condensed",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
});

const sourceCodePro = Source_Code_Pro({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-source-code-pro",
});

export const metadata: Metadata = {
  title: "CodeBattle — Write Code. Outbuild Live Rivals.",
  description:
    "Step into real-time coding duels, outbuild live competitors, and keep your daily streak burning before the clock hits zero.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn(
        "dark h-full antialiased",
        barlowCondensed.variable,
        inter.variable,
        sourceCodePro.variable
      )}
    >
      <body className="min-h-full flex flex-col bg-surface text-on-surface selection:bg-primary/90 selection:text-white overflow-x-hidden">
        <QueryProvider>
          <Navbar />
          <main className="flex-1 flex flex-col">{children}</main>
        </QueryProvider>
      </body>
    </html>
  );
}
