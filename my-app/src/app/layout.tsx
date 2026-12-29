import type { Metadata } from "next";
import { Barlow_Condensed, Source_Code_Pro } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { QueryProvider } from "@/components/providers/query-provider";
import { Navbar } from "@/components/navbar";

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-barlow-condensed",
});

const sourceCodePro = Source_Code_Pro({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-source-code-pro",
});

export const metadata: Metadata = {
  title: "CodeBattle — Write Code. Draw Steel.",
  description:
    "Code is your weapon. Step into the daily duel, outbuild live competitors in real time, and keep your streak burning before the clock hits zero.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn(
        "dark h-full antialiased",
        barlowCondensed.variable,
        sourceCodePro.variable
      )}
    >
      <body className="min-h-full flex flex-col bg-surface text-on-surface selection:bg-volt selection:text-on-volt overflow-x-hidden">
        <QueryProvider>
          <Navbar />
          <main className="flex-1 flex flex-col">{children}</main>
        </QueryProvider>
      </body>
    </html>
  );
}
