// Generated from the backend API reference (section 4.6) by scripts/split-api-doc.mjs.
// Do not edit by hand: update the backend doc, copy it here and re-run the script.

// ── Enums ──────────────────────────────────────────────────

export type Language = "hi" | "ta" | "te" | "mr" | "bn" | "kn" | "ml" | "gu" | "pa" | "or"
export type Level = "beginner" | "elementary" | "intermediate" | "advanced"
export type Goal = "daily_conversation" | "work" | "interviews" | "travel" | "confidence"
export type LessonCategory = "daily" | "work" | "career" | "travel"
export type TtsLanguage = "en-IN" | "hi-IN" | "ta-IN" | "te-IN"
export type TtsProviderName = "kokoro" | "sarvam"
export type SttMode = "transcribe" | "verbatim" | "codemix" | "translit"
export type SttProviderName = "sarvam"
export type ConversationStatus = "active" | "completed" | "abandoned"
export type MessageRole = "user" | "ai"
export type LessonAttemptResultType = "correct" | "wrong" | "said" | "close" | "missed" | "skipped"
export type MistakeKind = "grammar" | "tense" | "preposition" | "word_choice"

export type SttLanguageCode =
  | "unknown"
  | "hi-IN"
  | "bn-IN"
  | "kn-IN"
  | "ml-IN"
  | "mr-IN"
  | "od-IN"
  | "pa-IN"
  | "ta-IN"
  | "te-IN"
  | "en-IN"
  | "gu-IN"
  | "as-IN"
  | "ur-IN"
  | "ne-IN"
  | "kok-IN"
  | "ks-IN"
  | "sd-IN"
  | "sa-IN"
  | "sat-IN"
  | "mni-IN"
  | "brx-IN"
  | "mai-IN"
  | "doi-IN"

// ── Request Bodies ──────────────────────────────────────────

export interface OnboardingRequest {
  nativeLanguage: Language
  goal: Goal
  level: Level
  name?: string // max 50 chars
}

export interface ConversationStartRequest {
  lessonId: string
  attemptId?: string
}

export interface AttemptResultRequest {
  exerciseId: string
  result: LessonAttemptResultType
  answer?: string | string[]
  retry?: boolean
}

export interface AttemptCompleteRequest {
  bestStreak: number // integer, 0–200
}

export interface ConversationTurnRequest {
  text: string // 1–500 chars
}

export interface TtsRequest {
  text: string // 1–2500 chars
  language: TtsLanguage
  provider?: TtsProviderName
  voice?: string // 1–120 chars
  pace?: number // 0.5–2.0
}

export interface SttRequest {
  // multipart: "audio" file field
  language?: SttLanguageCode
  provider?: SttProviderName
  mode?: SttMode
}

// ── Response Bodies ─────────────────────────────────────────

export interface OnboardingResponse {
  userId: string
  user: User
  recommendedLesson: LessonListItem | null
  recommendedChapterLesson: RecommendedChapterLesson | null
}

export interface RecommendedChapterLesson {
  chapterSlug: string
  chapterTitle: string
  lessonOrder: number
  lessonRole: ChapterLessonRole
  lessonTitle: string
}

export interface HomeResponse {
  greetingName: string
  recommendedLesson: LessonListItem | null
  pathProgress: { completed: number; total: number }
  allCompleted: boolean
  placementDone: boolean
  recommendedChapterLesson: RecommendedChapterLesson | null
  chapterPath: {
    completedChapters: number
    totalChapters: number
    currentChapterSlug: string | null
    allCompleted: boolean
  }
  review: { available: boolean; dueCount: number }
}

export type PlacementItemKind = "mcq" | "listen_pick" | "read_aloud"

export type PlacementItem =
  | {
      id: string
      tier: number
      kind: "mcq"
      prompt: string
      options: string[]
      correct: string
      native?: string
    }
  | {
      id: string
      tier: number
      kind: "listen_pick"
      text: string
      options: string[]
      correct: string
    }
  | {
      id: string
      tier: number
      kind: "read_aloud"
      text: string
      native?: string
    }

export interface PlacementInstructions {
  mcq: string
  listen_pick: string
  read_aloud: string
  free: {
    en: string
    native: string
  }
}

export interface PlacementResponse {
  lang: string
  ladder: {
    passCount: number
  }
  total: number
  instructions: PlacementInstructions
  items: PlacementItem[]
  free: {
    maxSeconds: number
  }
}

export interface PlacementAnswer {
  itemId: string
  passed: boolean
  skipped?: boolean
}

export interface PlacementResultRequest {
  answers: PlacementAnswer[]
  sample?: string
}

export interface PlacementResultResponse {
  level: Level
  tiersPassed: number
  understanding: { passed: number; total: number }
  speaking: { passed: number; total: number; skipped: number }
}

export interface PlacementLevelRequest {
  level: Level
  source?: "test" | "beginner" | "manual"
}

export interface LessonListItem {
  id: string
  slug: string
  title: string
  category: LessonCategory
  level: Level
  objective: string
  estimatedMinutes: number
  sentenceCount: number
  exerciseCount: number
  unit: string
  order: number
  canDo: string
  progress: {
    status: "locked" | "available" | "completed"
    bestScore: number | null
    attempts: number
    unlockAfter: { id: string; title: string } | null
  }
  isCurrent: boolean
}

export interface LessonDetail extends LessonListItem {
  focus: string
  lang: string
  sentences: Sentence[]
  stages: Stage[]
  chat: Chat
}

export type ChapterLessonRole = "meet" | "build" | "speak" | "challenge"

export interface ChapterListItem {
  slug: string
  title: string
  canDo: string
  level: Level
  order: number
  completed: boolean
  testedOut: boolean
  status: "locked" | "available" | "completed"
  isCurrent: boolean
  skippedBelowStart: boolean
  lessons: Array<{
    order: number
    role: ChapterLessonRole
    title: string
    length: number
    status: "locked" | "available" | "completed"
    bestScore: number | null
  }>
}

export interface ChapterLessonMeta {
  chapterSlug: string
  order: number
  role: ChapterLessonRole
  title: string
  showHints: boolean
  requested: unknown
  picked: unknown
  warnings: string[]
  picks: Array<{
    exerciseSlug: string
    type: Exercise["type"]
    difficulty: number
    itemSlugs: string[]
  }>
}

export interface ChapterExerciseLesson {
  lang: string
  sentences: Sentence[]
  stages: Stage[]
  meta: ChapterLessonMeta & { role: "meet" | "build" | "speak" }
}

export interface ChapterChallengeLesson {
  lessonId: string
  meta: ChapterLessonMeta & { role: "challenge" }
}

export type ChapterLesson = ChapterExerciseLesson | ChapterChallengeLesson

export interface ChapterProgressResponse {
  chapterSlug: string
  lessonOrder: number
  bestScore: number
  attempts: number
  passed: boolean
  newlyPassed: boolean
  passScore: number
  nextLessonOrder: number | null
  completed: boolean
  testedOut: boolean
  score?: number
}

export interface ReviewResponse {
  available: boolean
  dueCount: number
  items: Array<{ itemSlug: string; text: string; strength: number; kind: "weak" | "fading" }>
}

export interface ReviewAttemptResponse {
  attemptId: string
  lesson: ChapterExerciseLesson
  snapshot: Array<{
    exerciseId: string
    stageId: string
    slug: string
    type: Exercise["type"]
    difficulty: number
    itemSlugs: string[]
  }>
}

export interface LessonProgressResponse {
  lessonId: string
  bestScore: number
  attempts: number
  passed: boolean
  newlyPassed: boolean
  passScore: number
  nextLessonId: string | null
  completedCount: number
  total: number
}

export interface Sentence {
  id: string
  text: string
  hi: string
  meaning: string
  tip: string
  chunks: string[]
}

export interface Stage {
  id: "words" | "sentences"
  title: string
  intro: string
  exercises: Exercise[]
}

export type Exercise =
  | McqExercise
  | GapExercise
  | ListenPickExercise
  | MatchPairsExercise
  | OrderWordsExercise
  | SpeakExercise
  | TypeGapExercise
  | DictationExercise
  | ReplySpeakExercise

export interface McqExercise {
  id: string
  type: "mcq"
  prompt: string
  promptHi?: string
  options: string[]
  correct: string
  explanation: string
  mistakeType?: MistakeKind
}
export interface GapExercise {
  id: string
  type: "gap"
  sentence: string
  hi: string
  options: string[]
  correct: string
  explanation: string
  mistakeType?: MistakeKind
}
export interface ListenPickExercise {
  id: string
  type: "listen_pick"
  prompt: string
  text: string
  options: string[]
  correct: string
  explanation: string
}
export interface MatchPairsExercise {
  id: string
  type: "match_pairs"
  prompt: string
  pairs: { en: string; hi: string }[]
}
export interface OrderWordsExercise {
  id: string
  type: "order_words"
  promptHi: string
  answer: string
  extraWords?: string[]
  explanation: string
  mistakeType?: MistakeKind
}
export interface SpeakExercise {
  id: string
  type: "speak"
  sentenceId: string
}
export interface TypeGapExercise {
  id: string
  type: "type_gap"
  sentence: string
  hi: string
  accept: string[]
  explanation: string
  mistakeType?: MistakeKind
}
export interface DictationExercise {
  id: string
  type: "dictation"
  text: string
  explanation: string
  mistakeType?: MistakeKind
}
export interface ReplySpeakExercise {
  id: string
  type: "reply_speak"
  ai: string
  hint: { en: string; hi: string; native: string }
  accept: string[]
  explanation: string
}

export interface Chat {
  aiRole: string
  userRole: string
  situation: string
  goal: string
  turns: ChatTurn[]
  closingLine: string
}

export interface ChatTurn {
  ai: string
  sentenceId: string
  hint: { en: string; hi: string; native: string }
}

export interface ConversationStartResponse {
  conversationId: string
  attemptId: string | null
  status: ConversationStatus
  messages: ConversationMessage[]
  turnsRemaining: number
}

export interface ConversationTurnResponse {
  reply: string
  audioUrl: string | null
  endConversation: boolean
  turnsRemaining: number
  progress: { current: number; total: number }
  hasMistake: boolean
  corrected: string
  explanation: string
  mistakeType: MistakeType
  correction: Correction | null
  feedback: ConversationFeedback | null
}

export interface ConversationEndResponse {
  conversationId: string
  attemptId: string | null
  status: ConversationStatus
  durationSec: number
  userTurns: number
  feedback: ConversationFeedback
}

export interface ConversationGetResponse {
  conversationId: string
  lessonId: string
  attemptId: string | null
  status: ConversationStatus
  messages: ConversationMessage[]
  startedAt: string // ISO 8601
  endedAt?: string // ISO 8601; present once completed
  durationSec?: number // present once completed
  feedback: ConversationFeedback | null
  chapterSlug?: string
  lessonOrder?: number
}

export interface ConversationMessage {
  role: MessageRole
  text: string
  audioUrl: string | null
  correction?: Correction | null // user messages only
  turnIndex: number
  outcome?: "exact" | "close" | "off" | "moved_on" // user messages only
  revealHint?: boolean // AI messages only
  createdAt: string // ISO 8601
}

export type MistakeType = "grammar" | "tense" | "preposition" | "word_choice" | "other"

export interface LessonAttemptResponse {
  attemptId: string
  lessonId: string | null
  source?: "review"
  reviewItems?: Array<{ itemSlug: string; strengthBefore: number; strengthAfter: number }>
  chapterSlug?: string
  lessonOrder?: number
  role?: ChapterLessonRole
  chapterLesson?: ChapterExerciseLesson
  startedAt: string
  completedAt: string | null
  bestStreak: number
  results: Array<{
    exerciseId: string
    stageId: "words" | "sentences"
    type: string
    result: LessonAttemptResultType
    retryResult?: "correct" | "wrong"
  }>
  mistakes: Array<{
    exerciseId: string
    original: string
    corrected: string
    explanation: string
    mistakeType: MistakeKind
  }>
}

export interface Correction {
  corrected: string
  explanation: string
  type: MistakeType
}

export interface FeedbackCorrection {
  original: string
  corrected: string
  explanation: string
  type: MistakeType
}

export interface ConversationFeedback {
  userTurns: number
  durationSec: number | null
  mistakeCount: number
  corrections: FeedbackCorrection[]
  targetPhrases: { used: string[]; missed: string[] }
}

export interface TtsResponse {
  audioUrl: string
  provider: TtsProviderName
  voice: string
  pace: number | null
  chars: number
  totalMs: number
  durationMs: number | null
  cached: boolean
}

export interface SttResponse {
  text: string
  languageCode: string | null
  provider: SttProviderName
  mode: SttMode
  totalMs: number
  durationSeconds: number | null
}

export interface ApiErrorResponse {
  error: {
    message: string
  }
}

export interface HealthResponse {
  success: boolean
  message: string
}

// ── Internal (not directly in API but part of User) ─────────

export interface User {
  _id: string
  name?: string
  nativeLanguage: Language
  level: Level
  goal: Goal
  dailyGoalMinutes: number
  placement: {
    selfReported: Level
    measured?: Level
    source?: "test" | "beginner" | "manual"
    completedAt?: string
    sample?: string
  }
  createdAt: string
  updatedAt: string
}
