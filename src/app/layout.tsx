import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import { PieceSprite } from "@/components/board/piece-sprite";
import { OfflineWorker } from "@/components/offline/offline-worker";
import { PictureInbox } from "@/components/workbench/picture-inbox";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { STATIC_SITE } from "@/lib/site";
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
  appleWebApp: { title: "ChessLab", statusBarStyle: "black" },
};

export const viewport: Viewport = {
  themeColor: "#121310",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${ui.variable} ${code.variable} antialiased`}
      suppressHydrationWarning
    >
      <body>
        {STATIC_SITE && <OfflineWorker />}
        <PieceSprite />
        <ThemeProvider>
          <TooltipProvider delayDuration={300}>
            <AppShell>{children}</AppShell>
            <PictureInbox />
            <Toaster
              position="bottom-right"
              mobileOffset={{ bottom: "calc(var(--nav-height) + 0.5rem)" }}
            />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
