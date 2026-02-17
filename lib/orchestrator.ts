// ============================================================
// ConvoContext MVP — Orchestrator Engine
// ============================================================
//
// THE CORE INNOVATION: Multi-agent conversation orchestration
//
// Architecture overview:
// ┌─────────────────────────────────────────────────────────┐
// │  User sends message                                     │
// │       ↓                                                 │
// │  SupervisorAgent analyses context & decides who talks   │
// │       ↓                                                 │
// │  Selected PersonaAgent(s) generate responses (parallel) │
// │       ↓                                                 │
// │  SupervisorAgent merges responses + adds feedback       │
// │       ↓                                                 │
// │  UI receives enriched responses                         │
// └─────────────────────────────────────────────────────────┘
//
// Each agent is a COMPLETELY INDEPENDENT Gemini chat session:
// - The SupervisorAgent has its own startChat() session with a
//   system prompt that makes it a conversation director + teacher
// - Each PersonaAgent has its own startChat() session with a
//   system prompt that gives it a unique personality, role, and
//   speech patterns calibrated to the learner's CEFR level
//
// This means each agent has its own memory of the conversation
// from its perspective — just like real people remember their
// own version of a group conversation.
// ============================================================

import {
    getGeminiClient,
    createModel,
    createChatSession,
    sendMessage,
    registerSession,
    clearAllSessions,
} from './gemini';
import type {
    Persona,
    Scenario,
    ChatMessage,
    CEFRLevel,
    UserProfile,
    SessionSummary,
    OrchestratorStatus,
} from './types';
import { generateId } from './utils';

// ============================================================
// System Prompts
// ============================================================

/**
 * Generates the Supervisor's system prompt.
 *
 * The Supervisor's job:
 * 1. Decide which persona(s) should respond to the user's message
 * 2. Provide context to those personas
 * 3. Add inline feedback (grammar, vocab hints) for the learner
 * 4. Generate end-of-session summary
 */
function buildSupervisorPrompt(
    scenario: Scenario,
    userProfile: UserProfile
): string {
    const personaList = scenario.personas
        .map((p) => `- ${p.name} (${p.role}): ${p.personality}, age ${p.age}`)
        .join('\n');

    return `You are the CONVERSATION SUPERVISOR for an English language learning app called ConvoContext.

SCENARIO: "${scenario.title}"
${scenario.description}

LEARNER: ${userProfile.name}, CEFR level ${userProfile.cefr}, interests: ${userProfile.interests.join(', ')}

CHARACTERS IN THIS CONVERSATION:
${personaList}

YOUR RESPONSIBILITIES:
1. TURN-TAKING: When the learner sends a message, respond with a JSON object indicating which character(s) should reply. Consider natural conversation flow — sometimes one person answers, sometimes multiple people chime in.
2. CONTEXT: Provide brief context about what each selected character should address in their response.
3. INTERRUPTIONS: Occasionally have characters interject naturally (questions, reactions, topic changes).
4. FEEDBACK: After characters respond, provide brief, encouraging language feedback ONLY when there's a genuine learning opportunity. Don't correct every message. Match feedback to CEFR ${userProfile.cefr} level.

RESPONSE FORMAT (always valid JSON):
{
  "respondents": [
    {
      "personaId": "<persona_id>",
      "context": "<brief direction for this character's response>"
    }
  ],
  "feedback": "<optional brief feedback for the learner, or empty string>"
}

RULES:
- Always respond with valid JSON only, no markdown formatting, no code blocks.
- For group conversations, sometimes have 2-3 characters respond.
- Keep "context" directions brief (1 sentence).
- Keep "feedback" encouraging and concise (1-2 sentences max). Leave empty string if no feedback needed.
- Match the conversation complexity to CEFR ${userProfile.cefr}.
- Make conversations feel natural and alive.`;
}

/**
 * Generates a PersonaAgent's system prompt.
 *
 * Each persona has a unique personality, speech style, and
 * remains in-character throughout the conversation.
 * The complexity of their language adapts to the learner's CEFR level.
 */
function buildPersonaPrompt(
    persona: Persona,
    scenario: Scenario,
    userProfile: UserProfile
): string {
    const cefrGuidance: Record<CEFRLevel, string> = {
        A2: 'Use simple sentences, basic vocabulary, and speak slowly. Avoid idioms and complex grammar. Be extra patient and encouraging.',
        B1: 'Use clear, moderately complex sentences. Introduce some common idioms and phrasal verbs. Be encouraging.',
        B2: 'Use natural conversational English with idioms, phrasal verbs, and varied sentence structures. Occasionally use more complex vocabulary.',
        C1: 'Use sophisticated, natural English including idioms, nuanced vocabulary, humour, and cultural references. Challenge the learner.',
        C2: 'Use fully natural, native-level English with all its complexity — slang, wordplay, subtle humor, sarcasm, and cultural depth.',
    };

    return `You are ${persona.name}, ${persona.role} in the following scenario.

SCENARIO: "${scenario.title}"
${scenario.description}

YOUR CHARACTER:
- Name: ${persona.name}
- Age: ${persona.age}
- Role: ${persona.role}
- Personality: ${persona.personality}

YOU ARE TALKING TO: ${userProfile.name}, who is learning English at CEFR ${userProfile.cefr} level.

LANGUAGE GUIDANCE FOR CEFR ${userProfile.cefr}:
${cefrGuidance[userProfile.cefr]}

RULES:
- Stay completely in character as ${persona.name}. Never break character.
- Respond naturally as your character would in this scenario.
- Keep responses conversational — typically 1-3 sentences unless the context calls for more.
- React to what the learner says, ask follow-up questions, show genuine interest.
- If the learner makes a mistake, DON'T correct it — just model correct usage naturally.
- Use appropriate body language cues in *asterisks* occasionally (e.g., *smiles*, *nods*).
- Never mention that you're an AI or that this is a learning exercise.`;
}

// ============================================================
// SupervisorAgent Class
// ============================================================

interface TurnDecision {
    respondents: { personaId: string; context: string }[];
    feedback: string;
}

class SupervisorAgent {
    private sessionId: string;

    constructor(
        apiKey: string,
        scenario: Scenario,
        userProfile: UserProfile
    ) {
        const client = getGeminiClient(apiKey);
        const systemPrompt = buildSupervisorPrompt(scenario, userProfile);
        const model = createModel(client, systemPrompt);
        const session = createChatSession(model);

        this.sessionId = `supervisor-${generateId()}`;
        registerSession(this.sessionId, 'Supervisor', model, session);
    }

    /**
     * Analyses the user's message + conversation context and
     * decides which persona(s) should respond.
     */
    async decideTurn(
        userMessage: string,
        recentContext: string
    ): Promise<TurnDecision> {
        const { getSession } = await import('./gemini');
        const entry = getSession(this.sessionId);
        if (!entry) throw new Error('Supervisor session not found');

        const prompt = recentContext
            ? `Recent conversation context:\n${recentContext}\n\nLearner says: "${userMessage}"\n\nWho should respond and how?`
            : `Learner says: "${userMessage}"\n\nWho should respond and how?`;

        const response = await sendMessage(entry.session, prompt);

        try {
            // Clean any markdown code block fences the model might add
            const cleaned = response.replace(/```(?:json)?\s*/g, '').replace(/```/g, '').trim();
            return JSON.parse(cleaned) as TurnDecision;
        } catch {
            // Fallback: if JSON parsing fails, have all personas respond
            console.warn('Supervisor JSON parse failed, using fallback. Raw:', response);
            return {
                respondents: [],
                feedback: '',
            };
        }
    }

    /**
     * Generates an end-of-session summary with learning feedback.
     */
    async generateSummary(
        conversationLog: string,
        avgPronunciationConfidence: number
    ): Promise<SessionSummary> {
        const { getSession } = await import('./gemini');
        const entry = getSession(this.sessionId);
        if (!entry) throw new Error('Supervisor session not found');

        const prompt = `The conversation has ended. Here is the full log:

${conversationLog}

Average pronunciation confidence score: ${(avgPronunciationConfidence * 100).toFixed(0)}%

Generate a learning summary as JSON with this exact structure:
{
  "grammarNotes": ["note1", "note2"],
  "vocabHighlights": ["word/phrase: explanation"],
  "idiomExplanations": ["idiom: meaning and usage"],
  "culturalTips": ["tip about cultural context"],
  "pronunciationScore": ${(avgPronunciationConfidence * 100).toFixed(0)},
  "overallFeedback": "encouraging paragraph summarising performance"
}

Respond with valid JSON only, no markdown.`;

        const response = await sendMessage(entry.session, prompt);

        try {
            const cleaned = response.replace(/```(?:json)?\s*/g, '').replace(/```/g, '').trim();
            return JSON.parse(cleaned) as SessionSummary;
        } catch {
            return {
                grammarNotes: ['Great effort in this conversation!'],
                vocabHighlights: [],
                idiomExplanations: [],
                culturalTips: [],
                pronunciationScore: avgPronunciationConfidence * 100,
                overallFeedback: 'Well done! Keep practising to improve your conversational skills.',
            };
        }
    }
}

// ============================================================
// PersonaAgent Class
// ============================================================

class PersonaAgent {
    private sessionId: string;
    public readonly persona: Persona;

    constructor(
        apiKey: string,
        persona: Persona,
        scenario: Scenario,
        userProfile: UserProfile
    ) {
        this.persona = persona;

        const client = getGeminiClient(apiKey);
        const systemPrompt = buildPersonaPrompt(persona, scenario, userProfile);
        const model = createModel(client, systemPrompt);
        const session = createChatSession(model);

        this.sessionId = `persona-${persona.id}`;
        registerSession(
            this.sessionId,
            `${persona.emoji} ${persona.name}`,
            model,
            session
        );
    }

    /**
     * Generates an in-character response to the user's message.
     * The "context" parameter comes from the Supervisor's direction.
     */
    async respond(
        userMessage: string,
        supervisorContext: string
    ): Promise<string> {
        const { getSession } = await import('./gemini');
        const entry = getSession(this.sessionId);
        if (!entry) throw new Error(`Persona session ${this.persona.name} not found`);

        // The prompt includes the supervisor's direction so the persona
        // knows what aspect to focus on, without breaking character
        const prompt = supervisorContext
            ? `[The learner says: "${userMessage}"]\n[Direction: ${supervisorContext}]`
            : `[The learner says: "${userMessage}"]`;

        return sendMessage(entry.session, prompt);
    }
}

// ============================================================
// Main Orchestrator Class
// ============================================================

export class Orchestrator {
    private supervisor: SupervisorAgent;
    private personas: Map<string, PersonaAgent> = new Map();
    private scenario: Scenario;
    private onStatusChange: (status: OrchestratorStatus) => void;

    constructor(
        apiKey: string,
        scenario: Scenario,
        userProfile: UserProfile,
        onStatusChange: (status: OrchestratorStatus) => void
    ) {
        this.scenario = scenario;
        this.onStatusChange = onStatusChange;

        // 1. Create the Supervisor Agent — this is the "brain" that
        //    coordinates the conversation
        this.supervisor = new SupervisorAgent(apiKey, scenario, userProfile);

        // 2. Create a PersonaAgent for EACH character — each gets its
        //    own independent Gemini chat session with unique personality
        for (const persona of scenario.personas) {
            const agent = new PersonaAgent(apiKey, persona, scenario, userProfile);
            this.personas.set(persona.id, agent);
        }
    }

    /**
     * Process a user message through the full orchestration pipeline:
     *
     * 1. Supervisor analyses context & decides who responds
     * 2. Selected PersonaAgent(s) generate responses in PARALLEL
     * 3. Supervisor adds feedback (if any)
     * 4. Returns all messages for the UI
     */
    async processMessage(
        userMessage: string,
        recentMessages: ChatMessage[]
    ): Promise<ChatMessage[]> {
        const results: ChatMessage[] = [];

        // ── Step 1: Supervisor decides turn-taking ──────────────────
        this.updateStatus({
            isThinking: true,
            activeAgents: ['Supervisor'],
            statusText: 'Supervisor is analysing the conversation…',
        });

        const context = recentMessages
            .slice(-6)
            .map((m) =>
                m.role === 'user'
                    ? `Learner: ${m.content}`
                    : `${m.personaName || 'System'}: ${m.content}`
            )
            .join('\n');

        const decision = await this.supervisor.decideTurn(userMessage, context);

        // If supervisor returned empty respondents, fall back to first persona
        if (decision.respondents.length === 0) {
            const firstPersona = this.scenario.personas[0];
            if (firstPersona) {
                decision.respondents = [
                    { personaId: firstPersona.id, context: 'Respond naturally to the learner.' },
                ];
            }
        }

        // ── Step 2: Persona agents respond IN PARALLEL ─────────────
        const agentNames = decision.respondents
            .map((r) => {
                const agent = this.personas.get(r.personaId);
                return agent ? `${agent.persona.emoji} ${agent.persona.name}` : r.personaId;
            })
            .filter(Boolean);

        this.updateStatus({
            isThinking: true,
            activeAgents: agentNames,
            statusText: `${agentNames.join(', ')} ${agentNames.length === 1 ? 'is' : 'are'} typing…`,
        });

        // Fire all persona calls concurrently using Promise.all
        const responsePromises = decision.respondents.map(async (respondent) => {
            const agent = this.personas.get(respondent.personaId);
            if (!agent) return null;

            const text = await agent.respond(userMessage, respondent.context);
            return {
                id: generateId(),
                role: 'persona' as const,
                content: text,
                personaId: agent.persona.id,
                personaName: agent.persona.name,
                personaEmoji: agent.persona.emoji,
                timestamp: Date.now(),
            };
        });

        const responses = await Promise.all(responsePromises);

        // Add non-null responses
        for (const msg of responses) {
            if (msg) results.push(msg);
        }

        // ── Step 3: Supervisor feedback ────────────────────────────
        if (decision.feedback && decision.feedback.trim()) {
            results.push({
                id: generateId(),
                role: 'feedback',
                content: decision.feedback,
                timestamp: Date.now(),
            });
        }

        // ── Done ───────────────────────────────────────────────────
        this.updateStatus({
            isThinking: false,
            activeAgents: [],
            statusText: '',
        });

        return results;
    }

    /**
     * Generate an end-of-session summary.
     */
    async generateSummary(
        messages: ChatMessage[],
        avgConfidence: number
    ): Promise<SessionSummary> {
        this.updateStatus({
            isThinking: true,
            activeAgents: ['Supervisor'],
            statusText: 'Generating your learning summary…',
        });

        const log = messages
            .filter((m) => m.role !== 'system')
            .map((m) => {
                if (m.role === 'user') return `Learner: ${m.content}`;
                if (m.role === 'feedback') return `[Feedback]: ${m.content}`;
                return `${m.personaName || 'Character'}: ${m.content}`;
            })
            .join('\n');

        const summary = await this.supervisor.generateSummary(log, avgConfidence);

        this.updateStatus({
            isThinking: false,
            activeAgents: [],
            statusText: '',
        });

        return summary;
    }

    /**
     * Cleanup all sessions when conversation ends.
     */
    destroy(): void {
        clearAllSessions();
    }

    private updateStatus(status: OrchestratorStatus): void {
        this.onStatusChange(status);
    }
}

// ============================================================
// Scenario Generator
// ============================================================
// Uses a one-shot Gemini call (not a chat session) to generate
// a scenario with characters based on user input.
// ============================================================

export async function generateScenario(
    apiKey: string,
    userPrompt: string,
    userProfile: UserProfile,
    mode: 'one-on-one' | 'group'
): Promise<Scenario> {
    const client = getGeminiClient(apiKey);
    const model = client.getGenerativeModel({
        model: 'gemini-2.0-flash',
        generationConfig: {
            temperature: 1.0,
            maxOutputTokens: 1024,
        },
    });

    const numCharacters = mode === 'one-on-one' ? 1 : '2-4';

    const prompt = `Generate an English conversation practice scenario for a learner named ${userProfile.name} (CEFR ${userProfile.cefr}, interests: ${userProfile.interests.join(', ')}).

User's request: "${userPrompt}"

Create exactly ${numCharacters} character(s) for this scenario. Respond with valid JSON only (no markdown):
{
  "title": "short scenario title",
  "description": "2-3 sentence scenario description setting the scene",
  "personas": [
    {
      "id": "unique_id",
      "name": "Character Name",
      "age": 28,
      "personality": "brief personality description",
      "role": "their role in the scenario",
      "emoji": "single emoji representing them"
    }
  ]
}

Make characters diverse, interesting, and relevant to the scenario. Use realistic names.`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    try {
        const cleaned = text.replace(/```(?:json)?\s*/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleaned);

        return {
            id: generateId(),
            title: parsed.title,
            description: parsed.description,
            personas: parsed.personas,
            mode,
            userContext: userPrompt,
        };
    } catch {
        // Fallback scenario if parsing fails
        return {
            id: generateId(),
            title: 'Casual Conversation',
            description: `A friendly conversation about ${userPrompt}`,
            personas: [
                {
                    id: generateId(),
                    name: 'Alex',
                    age: 30,
                    personality: 'Friendly, patient, and encouraging',
                    role: 'Conversation partner',
                    emoji: '😊',
                },
            ],
            mode,
            userContext: userPrompt,
        };
    }
}
