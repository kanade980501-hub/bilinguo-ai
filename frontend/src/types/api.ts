export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type DisplayMode = 'immersion' | 'bilingual';

export interface ComponentHealth {
  status: 'up' | 'down';
  detail: string;
}

export interface HealthResponse {
  status: 'ready' | 'degraded';
  api: ComponentHealth;
  database: ComponentHealth;
  ollama: ComponentHealth;
  model: string;
}

export interface LessonExample {
  english: string;
  chinese: string;
  note_en: string;
  note_zh: string;
}

export interface QuizQuestion {
  question_en: string;
  question_zh: string;
  options: string[];
  answer_index: number;
  explanation_en: string;
  explanation_zh: string;
}

export interface GeneratedLesson {
  title_en: string;
  title_zh: string;
  objective_en: string;
  objective_zh: string;
  explanation_en: string;
  explanation_zh: string;
  examples: LessonExample[];
  quiz: QuizQuestion[];
}

export interface Lesson {
  id: string;
  topic: string;
  cefr_level: CefrLevel;
  display_mode: DisplayMode;
  model_name: string;
  content: GeneratedLesson;
  created_at: string;
}

export interface LessonListResponse {
  items: Lesson[];
  total: number;
}

export interface LessonGenerationRequest {
  topic: string;
  cefr_level: CefrLevel;
  display_mode: DisplayMode;
}

