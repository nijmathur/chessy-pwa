import { computeAiMove, type Difficulty } from '../engine/ai';

interface AiRequest {
  fen: string;
  difficulty: Difficulty;
  aiColor: 'w' | 'b';
  /** Echoed back so the main thread can drop stale responses. */
  reqId?: number;
}

self.onmessage = (e: MessageEvent<AiRequest>) => {
  const { fen, difficulty, aiColor, reqId } = e.data;
  const uciMove = computeAiMove(fen, difficulty, aiColor);
  self.postMessage({ uciMove, reqId });
};
