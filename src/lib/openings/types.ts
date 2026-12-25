import type { Side } from "../chess/position";

export type StructureId =
  | "symmetric-center"
  | "spanish"
  | "italian"
  | "open-e4"
  | "kings-gambit"
  | "small-center"
  | "dragon"
  | "sveshnikov"
  | "maroczy"
  | "french-chain"
  | "caro-slav"
  | "carlsbad"
  | "isolani"
  | "hanging"
  | "stonewall"
  | "kings-indian"
  | "benoni"
  | "benko"
  | "grunfeld"
  | "nimzo-doubled"
  | "queens-indian"
  | "london"
  | "reversed-sicilian"
  | "fianchetto";

export interface PawnStructure {
  id: StructureId;
  name: string;
  example: string;
  description: string;
  keySquares: string[];
  strongPieces: string[];
  weakPieces: string[];
  exchanges: string[];
  endgame: {
    types: string[];
    goodStructure: string;
    king: string;
    conversion: string;
    principles: string[];
    mistakes: string[];
  };
}

export interface StrategyContent {
  summary: string;
  structures: StructureId[];
  opening: {
    goals: string[];
    ideas: string[];
    center: string;
    development: string;
    kingSafety: string;
    mistakes: string[];
  };
  middlegame: {
    white: string[];
    black: string[];
    attack: string;
    defence: string;
    tactics: string[];
  };
  endgame: string;
}

export interface GuideVariation {
  name: string;
  moves: string;
  note: string;
}

export interface OpeningGuide extends StrategyContent {
  id: string;
  name: string;
  viName: string;
  eco: string;
  side: Side;
  popularity: 1 | 2 | 3;
  anchors: string[];
  families: string[];
  tags: string[];
  variations: GuideVariation[];
}

export type GroupId =
  | "open"
  | "semi-open"
  | "closed"
  | "indian"
  | "semi-closed"
  | "flank";

export interface GroupGuide extends StrategyContent {
  id: GroupId;
  viName: string;
}

export interface Opening {
  id: number;
  eco: string;
  name: string;
  family: string;
  variation: string;
  sans: string;
  path: number[];
  side: Side;
}

export interface Continuation {
  san: string;
  count: number;
  opening: Opening | undefined;
}

export interface RawBook {
  positions: string[];
  openings: [eco: string, name: string, sans: string, path: number[]][];
}
