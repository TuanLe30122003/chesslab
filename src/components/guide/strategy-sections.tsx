import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { MiniBoard } from "@/components/board/mini-board";
import { STRUCTURES } from "@/data/guides/structures";
import { formatLine, type Side } from "@/lib/chess/position";
import {
  analysisHref,
  illustrate,
  pawnSkeleton,
  squaresIn,
} from "@/lib/openings/illustration";
import type {
  GuideVariation,
  PawnStructure,
  StrategyContent,
  StructureId,
} from "@/lib/openings/types";
import { cn } from "@/lib/utils";

export interface SectionProps {
  content: StrategyContent;
  side: Side;
  wide?: boolean;
}

export function Topic({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h4 className="mb-1.5 text-sm font-semibold">{title}</h4>
      <div className="text-sm leading-relaxed text-foreground/85">
        {children}
      </div>
    </section>
  );
}

export function Points({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1">
      {items.map((item) => (
        <li key={item} className="relative pl-4">
          <span
            aria-hidden
            className="absolute top-[0.7em] left-0.5 size-1.5 -translate-y-1/2 rounded-full bg-muted-foreground/60"
          />
          {item}
        </li>
      ))}
    </ul>
  );
}

const grid = (wide?: boolean) =>
  cn("grid gap-x-10 gap-y-5", wide && "md:grid-cols-2");

function SidePlans({
  title,
  side,
  items,
}: {
  title: string;
  side: Side;
  items: string[];
}) {
  return (
    <section className="rounded-md bg-muted/40 p-3">
      <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold">
        <span
          aria-hidden
          className={cn(
            "size-3 rounded-full border",
            side === "white"
              ? "border-black/30 bg-white"
              : "border-white/40 bg-neutral-900",
          )}
        />
        {title}
      </h4>
      <div className="text-sm leading-relaxed text-foreground/85">
        <Points items={items} />
      </div>
    </section>
  );
}

const structuresOf = (ids: StructureId[]) => ids.map((id) => STRUCTURES[id]);

function StructureFigure({
  structure,
  side,
  skeleton = false,
}: {
  structure: PawnStructure;
  side: Side;
  skeleton?: boolean;
}) {
  const { fen, lastMove } = illustrate(structure.example);
  return (
    <figure className="w-full max-w-56 shrink-0">
      <Link
        href={analysisHref(structure.example, side)}
        className="block rounded-[3px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <MiniBoard
          fen={skeleton ? pawnSkeleton(fen) : fen}
          orientation={side}
          lastMove={skeleton ? null : lastMove}
          marks={skeleton ? undefined : squaresIn(structure.keySquares)}
          label={
            skeleton
              ? `Khung tốt: ${structure.name}`
              : `Thế cờ minh họa: ${structure.name}`
          }
        />
      </Link>
      <figcaption className="mt-1.5 text-xs text-muted-foreground">
        {skeleton
          ? "Khung tốt còn lại khi đã đổi quân"
          : "Ô tô xanh là các ô quan trọng"}
      </figcaption>
    </figure>
  );
}

export function OpeningPhase({ content, wide }: SectionProps) {
  const { opening } = content;
  return (
    <div className={grid(wide)}>
      <Topic title="Mục tiêu">
        <Points items={opening.goals} />
      </Topic>
      <Topic title="Ý tưởng chính">
        <Points items={opening.ideas} />
      </Topic>
      <Topic title="Kiểm soát trung tâm">{opening.center}</Topic>
      <Topic title="Phát triển quân">{opening.development}</Topic>
      <Topic title="An toàn Vua">{opening.kingSafety}</Topic>
      <Topic title="Sai lầm phổ biến">
        <Points items={opening.mistakes} />
      </Topic>
    </div>
  );
}

export function MiddlegamePhase({ content, side, wide }: SectionProps) {
  const { middlegame } = content;
  return (
    <div className="space-y-6">
      <div className={cn("grid gap-3", wide && "md:grid-cols-2")}>
        <SidePlans
          title="Kế hoạch của Trắng"
          side="white"
          items={middlegame.white}
        />
        <SidePlans
          title="Kế hoạch của Đen"
          side="black"
          items={middlegame.black}
        />
      </div>
      <div className={grid(wide)}>
        <Topic title="Tấn công">{middlegame.attack}</Topic>
        <Topic title="Phòng thủ">{middlegame.defence}</Topic>
        <Topic title="Mô-típ chiến thuật">
          <Points items={middlegame.tactics} />
        </Topic>
      </div>
      {structuresOf(content.structures).map((structure) => (
        <section key={structure.id} className="border-t pt-5">
          <h4 className="font-semibold">Cấu trúc tốt: {structure.name}</h4>
          <p className="mt-1 max-w-prose text-sm leading-relaxed text-foreground/85">
            {structure.description}
          </p>
          <div className={cn("mt-4 flex flex-col gap-5", wide && "md:flex-row md:gap-8")}>
            <StructureFigure structure={structure} side={side} />
            <div className={cn("flex-1", grid(wide))}>
              <Topic title="Ô quan trọng">
                <Points items={structure.keySquares} />
              </Topic>
              <Topic title="Nên đổi hay giữ">
                <Points items={structure.exchanges} />
              </Topic>
              <Topic title="Quân mạnh">
                <Points items={structure.strongPieces} />
              </Topic>
              <Topic title="Quân yếu">
                <Points items={structure.weakPieces} />
              </Topic>
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}

export function EndgamePhase({ content, side, wide }: SectionProps) {
  return (
    <div className="space-y-6">
      <p className="max-w-prose text-sm leading-relaxed text-foreground/85">
        {content.endgame}
      </p>
      {structuresOf(content.structures).map((structure) => (
        <section key={structure.id} className="border-t pt-5">
          <h4 className="font-semibold">Từ cấu trúc: {structure.name}</h4>
          <div className={cn("mt-4 flex flex-col gap-5", wide && "md:flex-row md:gap-8")}>
            <StructureFigure structure={structure} side={side} skeleton />
            <div className={cn("flex-1", grid(wide))}>
              <Topic title="Dạng tàn cuộc thường gặp">
                <Points items={structure.endgame.types} />
              </Topic>
              <Topic title="Cấu trúc tốt có lợi">
                {structure.endgame.goodStructure}
              </Topic>
              <Topic title="Hoạt động của Vua">{structure.endgame.king}</Topic>
              <Topic title="Chuyển hóa ưu thế">
                {structure.endgame.conversion}
              </Topic>
              <Topic title="Nguyên tắc">
                <Points items={structure.endgame.principles} />
              </Topic>
              <Topic title="Sai lầm cần tránh">
                <Points items={structure.endgame.mistakes} />
              </Topic>
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}

export function VariationGrid({
  variations,
  side,
}: {
  variations: GuideVariation[];
  side: Side;
}) {
  return (
    <ul className="grid gap-x-6 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
      {variations.map(({ name, moves, note }) => {
        const { fen, lastMove } = illustrate(moves);
        return (
          <li key={moves}>
            <Link
              href={analysisHref(moves, side)}
              className="group flex gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <MiniBoard
                fen={fen}
                orientation={side}
                lastMove={lastMove}
                label={`Thế cờ sau ${name}`}
                className="w-28 shrink-0 self-start"
              />
              <span className="min-w-0">
                <span className="flex items-start gap-1 text-sm font-semibold group-hover:underline">
                  {name}
                  <ArrowUpRight
                    className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
                    aria-hidden
                  />
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                  {formatLine(moves.split(" "))}
                </span>
                <span className="mt-1 block text-[13px] leading-snug text-foreground/85">
                  {note}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function SourceNote({ inherited }: { inherited?: string }) {
  return (
    <p className="text-xs leading-relaxed text-muted-foreground">
      {inherited && <>{inherited} </>}
      Nội dung tổng hợp từ lý thuyết khai cuộc phổ thông, chưa trích dẫn từng
      nguồn. Khi một nhận định quan trọng với bạn, hãy kiểm tra lại bằng engine.
    </p>
  );
}
