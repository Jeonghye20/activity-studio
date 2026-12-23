export type WorksheetType = 'concept' | 'escape' | 'mystery' | 'practice' | 'ailab' | 'design' | 'analysis' | 'discussion' | 'free';
export type SectionRole = 'start' | 'main' | 'wrap';
export type Situation = 'wrap' | 'quiz' | 'level' | 'focus';

export interface CodeLine { k?: string; d: number; t: string; }

export type Block = {
  id: string;
  kind: string;
  method: string;
  prompt: string;
  hint?: string;
  explain?: string;
  gate?: boolean;
  reward?: string;
  hidden?: boolean;
  code?: CodeLine[];
  afterLock?: boolean;
  // kind-specific fields (keep as any for renderer compat)
  [key: string]: unknown;
};

export interface Section {
  role: SectionRole;
  title: string;
  blocks: Block[];
}

export interface Worksheet {
  id: string;
  unit: string;
  title: string;
  type: WorksheetType;
  minutes: number;
  mode?: string[];
  goal: string;
  keywords: string[];
  situations: Situation[];
  wrapOn: boolean;
  story?: string;
  lock?: Record<string, unknown>;
  heroArt?: number;
  heroImg?: string;
  heroFit?: string;
  heroAlt?: string;
  cardImg?: string;
  cardFit?: string;
  sections: Section[];
}

export interface WorksheetSummary {
  id: string;
  unit: string;
  title: string;
  type: WorksheetType;
  minutes: number;
  goal: string;
  keywords: string[];
  situations: Situation[];
  heroImg?: string;
  heroFit?: string;
  cardImg?: string;
  cardFit?: string;
}

export interface CurriculumUnit {
  code: string;
  chapter: string;
  section: string;
  subsection: string;
  title: string;
  pages?: string;
  goal?: string;
  standards: string[];
}

export interface Curriculum {
  textbook: { publisher: string; subject: string; school: string; curriculum: string; };
  standards: { code: string; area: string; text: string; }[];
  units: CurriculumUnit[];
}

export const TYPE_LABEL: Record<WorksheetType, string> = {
  concept: '개념 확인',
  escape: '탈출 게임',
  mystery: '추리 게임',
  practice: '코드 탐구',
  ailab: 'AI 실험실',
  design: '문제 설계',
  analysis: '자료 분석',
  discussion: '토론·의견',
  free: '자유형',
};

export const TYPE_GAME: Record<WorksheetType, boolean> = {
  concept: false,
  escape: true,
  mystery: true,
  practice: false,
  ailab: false,
  design: false,
  analysis: false,
  discussion: false,
  free: false,
};
