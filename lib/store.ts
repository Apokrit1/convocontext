// ============================================================
// ConvoContext MVP — Zustand Store
// ============================================================
// Central state management with localStorage persistence.
// No backend, no auth — everything lives in the browser.
// ============================================================

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
    UserProfile,
    ApiKeys,
    ConversationSession,
    Scenario,
    ChatMessage,
    OrchestratorStatus,
    SessionSummary,
    AppSettings,
} from './types';

interface AppState {
    // ── User Profile ──────────────────────────────────────────
    userProfile: UserProfile | null;
    setUserProfile: (profile: UserProfile) => void;

    // ── API Keys ──────────────────────────────────────────────
    apiKeys: ApiKeys;
    setApiKeys: (keys: Partial<ApiKeys>) => void;

    // ── Current Session ───────────────────────────────────────
    currentScenario: Scenario | null;
    setCurrentScenario: (scenario: Scenario | null) => void;

    currentMessages: ChatMessage[];
    addMessage: (message: ChatMessage) => void;
    addMessages: (messages: ChatMessage[]) => void;
    clearCurrentMessages: () => void;

    // ── Orchestrator Status ───────────────────────────────────
    orchestratorStatus: OrchestratorStatus;
    setOrchestratorStatus: (status: OrchestratorStatus) => void;

    // ── Session Summary ───────────────────────────────────────
    currentSummary: SessionSummary | null;
    setCurrentSummary: (summary: SessionSummary | null) => void;

    // ── History ───────────────────────────────────────────────
    history: ConversationSession[];
    saveSession: (session: ConversationSession) => void;
    deleteSession: (id: string) => void;

    // ── Settings ──────────────────────────────────────────────
    settings: AppSettings;
    updateSettings: (settings: Partial<AppSettings>) => void;

    // ── Pronunciation tracking ────────────────────────────────
    pronunciationScores: number[];
    addPronunciationScore: (score: number) => void;
    clearPronunciationScores: () => void;

    // ── Navigation / UI state ─────────────────────────────────
    selectedWord: string | null;
    setSelectedWord: (word: string | null) => void;

    showSummary: boolean;
    setShowSummary: (show: boolean) => void;

    // ── Reset ─────────────────────────────────────────────────
    resetSession: () => void;
}

export const useAppStore = create<AppState>()(
    persist(
        (set) => ({
            // ── User Profile ────────────────────────────────────────
            userProfile: null,
            setUserProfile: (profile) => set({ userProfile: profile }),

            // ── API Keys ────────────────────────────────────────────
            apiKeys: { geminiKey: '' },
            setApiKeys: (keys) =>
                set((state) => ({
                    apiKeys: { ...state.apiKeys, ...keys },
                })),

            // ── Current Session ─────────────────────────────────────
            currentScenario: null,
            setCurrentScenario: (scenario) => set({ currentScenario: scenario }),

            currentMessages: [],
            addMessage: (message) =>
                set((state) => ({
                    currentMessages: [...state.currentMessages, message],
                })),
            addMessages: (messages) =>
                set((state) => ({
                    currentMessages: [...state.currentMessages, ...messages],
                })),
            clearCurrentMessages: () => set({ currentMessages: [] }),

            // ── Orchestrator Status ─────────────────────────────────
            orchestratorStatus: {
                isThinking: false,
                activeAgents: [],
                statusText: '',
            },
            setOrchestratorStatus: (status) =>
                set({ orchestratorStatus: status }),

            // ── Session Summary ─────────────────────────────────────
            currentSummary: null,
            setCurrentSummary: (summary) => set({ currentSummary: summary }),

            // ── History ─────────────────────────────────────────────
            history: [],
            saveSession: (session) =>
                set((state) => ({
                    history: [session, ...state.history],
                })),
            deleteSession: (id) =>
                set((state) => ({
                    history: state.history.filter((s) => s.id !== id),
                })),

            // ── Settings ────────────────────────────────────────────
            settings: {
                theme: 'system',
                accent: 'en-US',
                autoSpeak: false,
                streamResponses: true,
            },
            updateSettings: (newSettings) =>
                set((state) => ({
                    settings: { ...state.settings, ...newSettings },
                })),

            // ── Pronunciation ───────────────────────────────────────
            pronunciationScores: [],
            addPronunciationScore: (score) =>
                set((state) => ({
                    pronunciationScores: [...state.pronunciationScores, score],
                })),
            clearPronunciationScores: () => set({ pronunciationScores: [] }),

            // ── Navigation / UI ─────────────────────────────────────
            selectedWord: null,
            setSelectedWord: (word) => set({ selectedWord: word }),

            showSummary: false,
            setShowSummary: (show) => set({ showSummary: show }),

            // ── Reset Session ───────────────────────────────────────
            resetSession: () =>
                set({
                    currentScenario: null,
                    currentMessages: [],
                    currentSummary: null,
                    orchestratorStatus: {
                        isThinking: false,
                        activeAgents: [],
                        statusText: '',
                    },
                    pronunciationScores: [],
                    selectedWord: null,
                    showSummary: false,
                }),
        }),
        {
            name: 'convocontext-storage',
            // Only persist these keys — transient state (orchestratorStatus,
            // selectedWord, showSummary) is excluded from localStorage
            partialize: (state) => ({
                userProfile: state.userProfile,
                apiKeys: state.apiKeys,
                history: state.history,
                settings: state.settings,
            }),
        }
    )
);
