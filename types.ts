
export enum GameState {
  IDLE = 'IDLE',
  SELECTING_LEVEL = 'SELECTING_LEVEL',
  PLAYING = 'PLAYING',
  WON = 'WON',
  LOST = 'LOST'
}

export type DifficultyLevel = 'EASY' | 'MEDIUM' | 'HARD';

export interface LevelConfig {
  range: number;
  attempts: number;
  prize: number;
  buyIn: number;
}

export const LEVELS: Record<DifficultyLevel, LevelConfig> = {
  EASY: { range: 100, attempts: 10, prize: 1000, buyIn: 50 },
  MEDIUM: { range: 60, attempts: 7, prize: 2000, buyIn: 100 },
  HARD: { range: 30, attempts: 5, prize: 5000, buyIn: 250 }
};

export interface GuessRecord {
  value: number;
  timestamp: number;
  feedback: string;
}

export interface UserStats {
  balance: number;
  totalWins: number;
  totalGames: number;
  highScore: number;
  totalDeposited: number;
  lastDailyClaim?: number;
}
