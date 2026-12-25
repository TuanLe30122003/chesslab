import { turnOf } from "../chess/position";
import { parseBestMove, parseInfo, type InfoLine } from "./uci";

export interface EngineOptions {
  url: string;
  threads: number;
  hash: number;
  onReady: () => void;
  onError: (message: string) => void;
}

export interface SearchRequest {
  fen: string;
  depth: number;
  multipv: number;
  elo?: number | null;
  onUpdate?: (lines: InfoLine[]) => void;
}

export interface SearchResult {
  lines: InfoLine[];
  best: string | null;
  completed: boolean;
}

interface Job extends SearchRequest {
  resolve: (result: SearchResult) => void;
  lines: InfoLine[];
  stopped: boolean;
}

const ABORTED: SearchResult = { lines: [], best: null, completed: false };

export class Engine {
  private readonly worker: Worker;
  private active: Job | null = null;
  private queued: Job | null = null;
  private ready = false;
  private multipv = 0;
  private elo: number | null = null;
  private disposed = false;

  constructor(private readonly options: EngineOptions) {
    this.worker = new Worker(options.url);
    this.worker.onmessage = (event: MessageEvent<unknown>) => {
      for (const line of String(event.data).split("\n")) this.receive(line);
    };
    this.worker.onerror = (event) => {
      this.options.onError(event.message || "Không tải được Stockfish");
    };
    this.send("uci");
  }

  search(request: SearchRequest): Promise<SearchResult> {
    return new Promise((resolve) => {
      if (this.disposed) {
        resolve(ABORTED);
        return;
      }
      this.cancelQueued();
      this.queued = { ...request, resolve, lines: [], stopped: false };
      this.stopActive();
      this.startNext();
    });
  }

  stop() {
    this.cancelQueued();
    this.stopActive();
  }

  dispose() {
    this.disposed = true;
    this.cancelQueued();
    this.active?.resolve(ABORTED);
    this.active = null;
    this.worker.terminate();
  }

  private send(command: string) {
    this.worker.postMessage(command);
  }

  private cancelQueued() {
    this.queued?.resolve(ABORTED);
    this.queued = null;
  }

  private stopActive() {
    if (this.active && !this.active.stopped) {
      this.active.stopped = true;
      this.send("stop");
    }
  }

  private startNext() {
    if (!this.ready || this.active || !this.queued) return;
    const job = this.queued;
    this.queued = null;
    this.active = job;
    if (this.multipv !== job.multipv) {
      this.multipv = job.multipv;
      this.send(`setoption name MultiPV value ${job.multipv}`);
    }
    this.limitStrength(job.elo ?? null);
    this.send(`position fen ${job.fen}`);
    this.send(`go depth ${job.depth}`);
  }

  private limitStrength(elo: number | null) {
    if (this.elo !== elo) {
      this.elo = elo;
      this.send(`setoption name UCI_LimitStrength value ${elo !== null}`);
      if (elo !== null) this.send(`setoption name UCI_Elo value ${elo}`);
    }
    if (elo !== null) this.send("ucinewgame");
  }

  private receive(line: string) {
    if (line === "uciok") {
      if (this.options.threads > 1) {
        this.send(`setoption name Threads value ${this.options.threads}`);
      }
      this.send(`setoption name Hash value ${this.options.hash}`);
      this.send("isready");
      return;
    }
    if (line === "readyok") {
      this.ready = true;
      this.options.onReady();
      this.startNext();
      return;
    }

    const job = this.active;
    if (!job) return;

    const best = parseBestMove(line);
    if (best !== undefined) {
      this.active = null;
      job.resolve({
        lines: job.lines.filter(Boolean),
        best,
        completed: !job.stopped,
      });
      this.startNext();
      return;
    }

    if (job.stopped) return;
    const info = parseInfo(line, turnOf(job.fen));
    if (!info || info.bound) return;
    job.lines = [...job.lines];
    job.lines[info.multipv - 1] = info;
    job.onUpdate?.(job.lines.filter(Boolean));
  }
}
