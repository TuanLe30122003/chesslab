import type { Metadata } from "next";
import { Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import { PieceSprite } from "@/components/board/piece-sprite";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { asset, STATIC_SITE } from "@/lib/site";
import "./globals.css";

const ui = Be_Vietnam_Pro({
  variable: "--font-ui",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

const code = JetBrains_Mono({
  variable: "--font-code",
  subsets: ["latin", "vietnamese"],
});

export const metadata: Metadata = {
  title: { default: "ChessLab", template: "%s | ChessLab" },
  description: "Nghiên cứu khai cuộc và phân tích thế cờ với Stockfish",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${ui.variable} ${code.variable} antialiased`}
      suppressHydrationWarning
    >
      {STATIC_SITE && (
        <head>
          <script src={asset("/isolation.js")} async />
        </head>
      )}
      <body>
        <PieceSprite />
        <ThemeProvider>
          <TooltipProvider delayDuration={300}>
            <AppShell>{children}</AppShell>
            <Toaster position="bottom-right" />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
