"use client";

import {
  BookOpen,
  FlaskConical,
  LayoutDashboard,
  Library,
  Microscope,
  Moon,
  Sun,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Suspense, ViewTransition, type ReactNode } from "react";
import { useSlidingMarker } from "@/hooks/use-sliding-marker";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/openings", label: "Khai cuộc", icon: BookOpen },
  { href: "/analysis", label: "Phân tích", icon: Microscope },
  { href: "/study", label: "Nghiên cứu", icon: FlaskConical },
  { href: "/repertoire", label: "Repertoire", icon: Library },
];

const SECTION_CHANGE = ["section"];

const highlight = (marker: HTMLElement, link: HTMLElement) => {
  marker.style.width = `${link.offsetWidth}px`;
  marker.style.height = `${link.offsetHeight}px`;
  marker.style.transform = `translate(${link.offsetLeft}px, ${link.offsetTop}px)`;
};

function NavLinks({ pathname }: { pathname: string | null }) {
  return LINKS.map(({ href, label, icon: Icon }) => {
    const active =
      pathname !== null &&
      (href === "/" ? pathname === "/" : pathname.startsWith(href));
    return (
      <Link
        key={href}
        href={href}
        transitionTypes={SECTION_CHANGE}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-md px-0.5 text-[11px] leading-4 whitespace-nowrap text-muted-foreground outline-none transition-[color,background-color,scale] active:scale-94 hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring md:flex-none md:gap-1 md:px-2 md:py-2.5 short:flex-none short:gap-0.5 short:px-2 short:py-1.5 xl:flex-row xl:gap-3 xl:px-3 xl:text-sm",
          active && "font-medium text-accent-foreground hover:bg-transparent",
        )}
      >
        <Icon
          className={cn("size-5 xl:size-4", active && "text-primary")}
          aria-hidden
        />
        {label}
      </Link>
    );
  });
}

function ActiveNavLinks() {
  return <NavLinks pathname={usePathname()} />;
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={() => setTheme(resolvedTheme === "light" ? "dark" : "light")}
      aria-label="Đổi giao diện sáng hoặc tối"
      className="hidden items-center justify-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring md:flex short:flex xl:justify-start"
    >
      <Sun className="hidden size-4 dark:block" aria-hidden />
      <Moon className="size-4 dark:hidden" aria-hidden />
      <span className="hidden xl:inline">Đổi nền</span>
    </button>
  );
}

function Logo() {
  return (
    <Link
      href="/"
      className="hidden items-center gap-2.5 rounded-md px-2 py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring md:flex short:hidden md:justify-center xl:justify-start xl:px-3"
    >
      <span
        aria-hidden
        className="grid size-7 grid-cols-2 overflow-hidden rounded-[5px]"
      >
        <span className="bg-board-light" />
        <span className="bg-board-dark" />
        <span className="bg-board-dark" />
        <span className="bg-board-light" />
      </span>
      <span className="hidden text-base font-semibold tracking-tight xl:inline">
        ChessLab
      </span>
      <span className="sr-only xl:hidden">ChessLab</span>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { list, marker } = useSlidingMarker<HTMLElement, HTMLSpanElement>(
    "a[aria-current=page]",
    highlight,
  );
  return (
    <div className="flex min-h-dvh flex-col-reverse md:h-dvh md:flex-row short:h-dvh short:flex-row">
      <nav
        ref={list}
        style={{ viewTransitionName: "site-nav" }}
        aria-label="Điều hướng chính"
        className="sticky bottom-0 z-40 flex h-(--nav-height) shrink-0 gap-1 border-t bg-sidebar p-1.5 pt-0.5 pr-[max(0.375rem,env(safe-area-inset-right))] pb-[max(0.25rem,env(safe-area-inset-bottom))] pl-[max(0.375rem,env(safe-area-inset-left))] md:relative md:h-auto md:w-24 md:flex-col md:border-t-0 md:border-r md:p-2 xl:w-52 short:no-scrollbar short:relative short:h-auto short:w-[calc(6rem+env(safe-area-inset-left))] short:flex-col short:overflow-y-auto short:border-t-0 short:border-r short:p-2 short:pb-[max(0.5rem,env(safe-area-inset-bottom))] short:pl-[max(0.5rem,env(safe-area-inset-left))]"
      >
        <span
          ref={marker}
          aria-hidden
          className="pointer-events-none absolute top-0 left-0 -z-10 rounded-md bg-accent opacity-0 transition-transform duration-300 ease-out"
        />
        <Logo />
        <Suspense fallback={<NavLinks pathname={null} />}>
          <ActiveNavLinks />
        </Suspense>
        <div className="hidden flex-1 md:block short:block" />
        <ThemeToggle />
      </nav>
      <ViewTransition
        default="none"
        update={{ section: "page", default: "none" }}
      >
        <main className="min-w-0 flex-1 pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] md:min-h-0 md:pl-0 md:overflow-y-auto short:min-h-0 short:overflow-y-auto short:pl-0">
          {children}
        </main>
      </ViewTransition>
    </div>
  );
}
