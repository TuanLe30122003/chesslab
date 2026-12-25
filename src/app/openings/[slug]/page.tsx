import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  EndgamePhase,
  MiddlegamePhase,
  OpeningPhase,
  SourceNote,
  VariationGrid,
} from "@/components/guide/strategy-sections";
import { LineViewer } from "@/components/openings/line-viewer";
import { MemberList } from "@/components/openings/member-list";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { StatsNotice } from "@/components/workbench/book-panel";
import { STATIC_SITE } from "@/lib/site";
import { openingPage, openingSlugs } from "@/server/book";

export const generateStaticParams = () =>
  openingSlugs().map((slug) => ({ slug }));

export async function generateMetadata({
  params,
}: PageProps<"/openings/[slug]">): Promise<Metadata> {
  const page = openingPage((await params).slug);
  return { title: page?.title ?? "Không tìm thấy khai cuộc" };
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-16 border-t py-8">
      <h2 className="mb-5 text-xl font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

async function OpeningArticle({
  params,
}: Pick<PageProps<"/openings/[slug]">, "params">) {
  const page = openingPage((await params).slug);
  if (!page) notFound();
  const { strategy, side } = page;

  const sections = [
    ...(page.curated.length > 0
      ? [{ id: "bien-the", label: "Biến thể chính" }]
      : []),
    { id: "khai-cuoc", label: "Khai cuộc" },
    { id: "trung-cuoc", label: "Trung cuộc" },
    { id: "tan-cuoc", label: "Tàn cuộc" },
    { id: "du-lieu", label: "Toàn bộ dữ liệu" },
  ];

  return (
    <article className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <div className="grid gap-8 py-6 md:grid-cols-[minmax(0,20rem)_1fr] lg:grid-cols-[minmax(0,26rem)_1fr] lg:gap-10">
        <LineViewer
          key={page.slug}
          slug={page.slug}
          sans={page.mainLine}
          side={side}
        />
        <header className="lg:pt-2">
          <p className="font-mono text-sm text-book">{page.ecoRange}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-balance">
            {page.title}
          </h1>
          <p className="mt-1 text-muted-foreground">{page.subtitle}</p>
          <p className="mt-5 max-w-prose leading-relaxed">{strategy.summary}</p>
          <dl className="mt-6 grid max-w-md grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Bên chọn</dt>
            <dd>{side === "white" ? "Trắng" : "Đen"}</dd>
            <dt className="text-muted-foreground">Nước vào</dt>
            <dd className="font-medium">{page.mainLineText}</dd>
            <dt className="text-muted-foreground">Trong dữ liệu</dt>
            <dd>{page.members.length} biến thể có tên</dd>
          </dl>
          {page.tags.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-1.5">
              {page.tags.map((tag) => (
                <li key={tag}>
                  <Badge variant="secondary">{tag}</Badge>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-6">
            <SourceNote inherited={page.inherited ?? undefined} />
          </div>
        </header>
      </div>

      <nav
        aria-label="Các phần trong trang"
        className="sticky top-0 z-10 -mx-4 overflow-x-auto border-t bg-background/95 px-4 backdrop-blur sm:-mx-6 sm:px-6"
      >
        <ul className="flex gap-5 text-sm whitespace-nowrap">
          {sections.map(({ id, label }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="block py-3 text-muted-foreground hover:text-foreground"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {page.curated.length > 0 && (
        <Section id="bien-the" title="Biến thể chính">
          <VariationGrid variations={page.curated} side={side} />
        </Section>
      )}
      <Section id="khai-cuoc" title="Khai cuộc">
        <OpeningPhase content={strategy} side={side} wide />
      </Section>
      <Section id="trung-cuoc" title="Trung cuộc">
        <MiddlegamePhase content={strategy} side={side} wide />
      </Section>
      <Section id="tan-cuoc" title="Tàn cuộc">
        <EndgamePhase content={strategy} side={side} wide />
      </Section>
      <Section id="du-lieu" title="Toàn bộ biến thể trong dữ liệu">
        <div className="-mx-3 mb-4 max-w-prose">
          <StatsNotice />
        </div>
        <MemberList members={page.members} side={side} />
      </Section>
    </article>
  );
}

export default function OpeningPage({
  params,
}: PageProps<"/openings/[slug]">) {
  if (STATIC_SITE) return <OpeningArticle params={params} />;
  return (
    <Suspense
      fallback={
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-6 lg:grid-cols-[26rem_1fr]">
          <Skeleton className="aspect-square w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <OpeningArticle params={params} />
    </Suspense>
  );
}
