// ============================================================
// ConvoContext MVP — TypeScript Type Definitions
// ============================================================

/** CEFR English proficiency levels */
export type CEFRLevel = 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

/** Available interest tags for personalisation */
export const INTEREST_TAGS = [
  'travel', 'business', 'food', 'gaming', 'dating',
  'sports', 'tech', 'music', 'movies', 'science',
  'fashion', 'health', 'art', 'pets', 'books',
] as const;

export type InterestTag = typeof INTEREST_TAGS[number];

/** User profile set during onboarding */
export interface UserProfile {
  name: string;
  cefr: CEFRLevel;
  interests: InterestTag[];
}

/** API keys stored in localStorage */
export interface ApiKeys {
  geminiKey: string;
  oxfordAppId?: string;
  oxfordAppKey?: string;
}

/** Persona/character generated for a scenario */
export interface Persona {
  id: string;
  name: string;
  age: number;
  personality: string;
  role: string;
  emoji: string;
}

/** A generated scenario */
export interface Scenario {
  id: string;
  title: string;
  description: string;
  personas: Persona[];
  mode: 'one-on-one' | 'group';
  userContext: string;
}

/** A single message in the conversation */
export interface ChatMessage {
  id: string;
  role: 'user' | 'persona' | 'system' | 'feedback';
  content: string;
  personaId?: string;
  personaName?: string;
  personaEmoji?: string;
  timestamp: number;
  confidence?: number; // Speech recognition confidence (0-1)
}

/** Orchestrator status for UI feedback */
export interface OrchestratorStatus {
  isThinking: boolean;
  activeAgents: string[]; // names of agents currently being queried
  statusText: string;
}

/** Session summary generated at end */
export interface SessionSummary {
  grammarNotes: string[];
  vocabHighlights: string[];
  idiomExplanations: string[];
  culturalTips: string[];
  pronunciationScore: number; // avg confidence from SpeechRecognition
  overallFeedback: string;
}

/** A saved conversation session */
export interface ConversationSession {
  id: string;
  scenario: Scenario;
  messages: ChatMessage[];
  summary?: SessionSummary;
  startedAt: number;
  endedAt?: number;
}

/** TTS accent options for SpeechSynthesis */
export const ACCENT_OPTIONS = [
  { label: 'US English', value: 'en-US' },
  { label: 'UK English', value: 'en-GB' },
  { label: 'Australian', value: 'en-AU' },
  { label: 'Indian', value: 'en-IN' },
] as const;

export type AccentValue = typeof ACCENT_OPTIONS[number]['value'];

/** Quick-start scenario presets */
export const QUICK_SCENARIOS = [
  { label: '☕ Coffee Shop Chat', prompt: 'Casual conversation at a coffee shop with locals' },
  { label: '💼 Job Interview', prompt: 'A job interview at a tech company' },
  { label: '✈️ Airport Check-in', prompt: 'Checking in at an international airport' },
  { label: '🎉 Party Small Talk', prompt: 'Making small talk at a house party with strangers' },
  { label: '🛒 Shopping for Clothes', prompt: 'Shopping at a clothing store and asking for help' },
  { label: '🏥 Doctor Visit', prompt: 'Visiting a doctor about a minor health concern' },
  { label: '🍕 Ordering Food', prompt: 'Ordering food at a busy restaurant' },
  { label: '🏨 Hotel Check-in', prompt: 'Checking into a hotel and asking about amenities' },
] as const;

/** Oxford dictionary lookup result */
export interface DictionaryResult {
  word: string;
  phonetic?: string;
  audioUrl?: string;
  meanings: {
    partOfSpeech: string;
    definitions: {
      definition: string;
      example?: string;
    }[];
  }[];
}

/** App settings */
export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  accent: AccentValue;
  autoSpeak: boolean;
  streamResponses: boolean;
}
