export type UUID = string;

export interface User {
  _id: UUID;
  email: string;
  name: string;
  password: string; // hashed
  cefrLevel: 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
  dailyGoalMinutes: number;
  createdAt: Date;
  streakDays: number;
  totalMinutes: number;
  lastStudyDate?: Date;
}

export interface ChatSession {
  _id: UUID;
  userId: UUID;
  level: User['cefrLevel'];
  topic: string;
  createdAt: Date;
  summary: string;
}

export interface ChatTurn {
  _id: string;
  sessionId: UUID;
  userId: UUID;
  role: 'user' | 'tutor';
  text: string;
  corrections?: Array<{ original: string; corrected: string; explanation: string; rule?: string }>;
  exercise?: unknown | null;
  createdAt: Date;
}

export interface SrsReview {
  userId: UUID;
  cardId: string;
  dueAt: Date;
  interval: number;
  ease: number;
  lastResult: 'easy' | 'good' | 'hard' | 'again';
  reviewedAt: Date;
}

export interface PronunciationAnalysis {
  _id: UUID;
  userId: UUID;
  phrase: string;
  transcript: string;
  score: number;
  tips: string[];
  createdAt: Date;
}

export interface LessonProgress {
  _id: UUID;
  userId: UUID;
  lessonId: string;
  completed: boolean;
  completedAt: Date;
}


