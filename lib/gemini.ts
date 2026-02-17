// ============================================================
// ConvoContext MVP — Gemini Client & Session Management
// ============================================================
//
// This module wraps the @google/generative-ai SDK to provide:
// 1. A shared Gemini client factory
// 2. Chat session creation with custom system prompts
// 3. Message sending (regular + streaming)
// 4. A session registry for managing multiple concurrent sessions
//    (each PersonaAgent and the SupervisorAgent has its own session)
// ============================================================

import {
    GoogleGenerativeAI,
    type ChatSession,
    type GenerativeModel,
    type GenerateContentStreamResult,
} from '@google/generative-ai';

/** The model to use */
const MODEL_NAME = 'gemini-2.0-flash';

/** Cached client instance */
let cachedClient: GoogleGenerativeAI | null = null;
let cachedApiKey: string = '';

/**
 * Creates or returns a cached GoogleGenerativeAI client.
 * If the API key changes, a new client is created.
 */
export function getGeminiClient(apiKey: string): GoogleGenerativeAI {
    if (!cachedClient || cachedApiKey !== apiKey) {
        cachedClient = new GoogleGenerativeAI(apiKey);
        cachedApiKey = apiKey;
    }
    return cachedClient;
}

/**
 * Creates a new generative model instance with a system instruction.
 * Each agent (Supervisor, Persona) gets its own model instance.
 */
export function createModel(
    client: GoogleGenerativeAI,
    systemInstruction: string
): GenerativeModel {
    return client.getGenerativeModel({
        model: MODEL_NAME,
        systemInstruction,
        generationConfig: {
            temperature: 0.9,
            topP: 0.95,
            topK: 40,
            maxOutputTokens: 1024,
        },
    });
}

/**
 * Creates a new chat session from a model.
 * Each session maintains its own conversation history, which is
 * critical for the orchestrator — each PersonaAgent lives in its
 * own chat session and "remembers" what happened in its thread.
 */
export function createChatSession(model: GenerativeModel): ChatSession {
    return model.startChat({ history: [] });
}

/**
 * Sends a message to a chat session and returns the text response.
 */
export async function sendMessage(
    session: ChatSession,
    message: string
): Promise<string> {
    const result = await session.sendMessage(message);
    return result.response.text();
}

/**
 * Sends a message with streaming enabled.
 * Returns the stream result for progressive UI updates.
 */
export async function sendMessageStream(
    session: ChatSession,
    message: string
): Promise<GenerateContentStreamResult> {
    return session.sendMessageStream(message);
}

// ============================================================
// Session Registry
// ============================================================
// The registry keeps track of all active Gemini chat sessions.
// This is used by the Orchestrator to manage the Supervisor +
// all PersonaAgent sessions, and to clean them up when a
// conversation ends.
// ============================================================

interface SessionEntry {
    id: string;
    label: string; // e.g. "Supervisor", "Sofia (Barista)", etc.
    model: GenerativeModel;
    session: ChatSession;
}

const sessionRegistry = new Map<string, SessionEntry>();

/**
 * Registers a new session in the registry.
 */
export function registerSession(
    id: string,
    label: string,
    model: GenerativeModel,
    session: ChatSession
): void {
    sessionRegistry.set(id, { id, label, model, session });
}

/**
 * Gets a session from the registry by ID.
 */
export function getSession(id: string): SessionEntry | undefined {
    return sessionRegistry.get(id);
}

/**
 * Removes a session from the registry.
 */
export function removeSession(id: string): void {
    sessionRegistry.delete(id);
}

/**
 * Clears ALL sessions — called when ending a conversation.
 */
export function clearAllSessions(): void {
    sessionRegistry.clear();
}

/**
 * Returns all active session labels (for UI display).
 */
export function getActiveSessionLabels(): string[] {
    return Array.from(sessionRegistry.values()).map((s) => s.label);
}
