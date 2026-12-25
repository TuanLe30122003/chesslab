"use client";

import { useMemo } from "react";
import {
  Area,
  ComposedChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useShallow } from "zustand/react/shallow";
import { useBook } from "@/hooks/use-book";
import { pathTo } from "@/lib/analysis/tree";
import { moveNumberLabel, positionKey } from "@/lib/chess/position";
import {
  formatScore,
  VERDICTS,
  winningChances,
  type Verdict,
} from "@/lib/engine/score";
import { useEngineStore } from "@/lib/engine/store";
import { useWorkbench } from "./context";
import { reviewMove } from "./use-review";

interface Point {
  ply: number;
  label: string;
  chance: number | null;
  score: string;
  verdict: Verdict | null;
}

const TICK_PAWNS = [3, 0, -3];
const TICKS = TICK_PAWNS.map((pawns) =>
  winningChances({ type: "cp", value: pawns * 100 }),
);
const tickLabel = (value: number) => {
  const pawns = TICK_PAWNS[TICKS.indexOf(value)];
  if (pawns === undefined) return "";
  return pawns > 0 ? `+${pawns}` : String(pawns).replace("-", "−");
};

const FLAG_COLORS: Partial<Record<Verdict, string>> = {
  inaccuracy: "var(--inaccuracy)",
  mistake: "var(--mistake)",
  blunder: "var(--blunder)",
};

function FlagDot(props: { cx?: number; cy?: number; payload?: Point }) {
  const { cx, cy, payload } = props;
  const color = payload?.verdict ? FLAG_COLORS[payload.verdict] : undefined;
  if (!color || cx === undefined || cy === undefined) return <g />;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={4}
      fill={color}
      stroke="var(--panel)"
      strokeWidth={2}
    />
  );
}

function GraphTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: readonly { payload?: Point }[];
}) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <div className="rounded-md border bg-popover px-2.5 py-1.5 text-xs shadow-md">
      <p className="tabular font-mono text-sm font-semibold">{point.score}</p>
      <p className="text-muted-foreground">
        {point.label}
        {point.verdict ? ` · ${VERDICTS[point.verdict].label}` : ""}
      </p>
    </div>
  );
}

export function EvalGraph() {
  const { book } = useBook();
  const line = useWorkbench(
    useShallow((state) => pathTo(state.tree, state.leaf)),
  );
  const current = useWorkbench((state) => state.current);
  const goToPly = useWorkbench((state) => state.goToPly);
  const evaluations = useEngineStore((state) => state.evaluations);

  const points = useMemo<Point[]>(
    () =>
      line.map((node, ply) => {
        const evaluation = evaluations[positionKey(node.fen)];
        const parent = ply > 0 ? line[ply - 1] : null;
        const score = evaluation?.lines[0].score;
        return {
          ply,
          label: parent
            ? `${moveNumberLabel(parent.fen, true)} ${node.move?.san}`
            : "Thế cờ ban đầu",
          chance: score ? winningChances(score) : null,
          score: score ? formatScore(score) : "Chưa chấm",
          verdict: parent
            ? (reviewMove(node, parent.fen, evaluations, book)?.judgement
                .verdict ?? null)
            : null,
        };
      }),
    [book, evaluations, line],
  );

  const currentPly = line.findIndex((node) => node.id === current);
  const graded = points.filter((point) => point.chance !== null).length;

  if (line.length < 2) {
    return (
      <div className="flex h-full items-center justify-center px-4 text-center text-[13px] text-muted-foreground">
        Biểu đồ đánh giá sẽ hiện ra khi có nước đi đầu tiên.
      </div>
    );
  }

  return (
    <div className="h-full" data-testid="eval-graph" data-graded={graded}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={points}
          margin={{ top: 6, right: 10, bottom: 2, left: 0 }}
          onClick={(state) => {
            const index = Number(state?.activeTooltipIndex);
            if (Number.isInteger(index)) goToPly(index);
          }}
          className="cursor-pointer"
        >
          <XAxis dataKey="ply" type="number" domain={[0, "dataMax"]} hide />
          <YAxis
            domain={[-1, 1]}
            ticks={TICKS}
            tickFormatter={tickLabel}
            width={32}
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
          />
          <ReferenceLine y={0} stroke="var(--border)" />
          {currentPly >= 0 && (
            <ReferenceLine
              x={currentPly}
              stroke="var(--foreground)"
              strokeOpacity={0.55}
            />
          )}
          <Tooltip
            content={<GraphTooltip />}
            cursor={{ stroke: "var(--muted-foreground)", strokeWidth: 1 }}
            isAnimationActive={false}
          />
          <Area
            dataKey="chance"
            type="linear"
            baseValue={0}
            stroke="var(--primary)"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            fill="var(--primary)"
            fillOpacity={0.12}
            dot={<FlagDot />}
            activeDot={{
              r: 4,
              fill: "var(--primary)",
              stroke: "var(--panel)",
              strokeWidth: 2,
            }}
            connectNulls
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
