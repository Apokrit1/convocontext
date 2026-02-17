'use client';

import { useRef, useCallback, useEffect } from 'react';
import { useAppStore } from '@/lib/store';
import { Orchestrator } from '@/lib/orchestrator';
import { generateId } from '@/lib/utils';
import type { Scenario, ChatMessage } from '@/lib/types';

/**
 * OrchestratorManager — React hook that manages the Orchestrator lifecycle.
 *
 * This hook creates and manages the multi-agent orchestrator:
 * - Creates a SupervisorAgent + PersonaAgent(s) when a scenario starts
 * - Routes user messages through the orchestration pipeline
 * - Generates end-of-session summaries
 * - Cleans up sessions on unmount
 */
export function useOrchestrator(scenario: Scenario | null) {
    const apiKeys = useAppStore((s) => s.apiKeys);
    const userProfile = useAppStore((s) => s.userProfile);
    const currentMessages = useAppStore((s) => s.currentMessages);
    const addMessage = useAppStore((s) => s.addMessage);
    const addMessages = useAppStore((s) => s.addMessages);
    const setOrchestratorStatus = useAppStore((s) => s.setOrchestratorStatus);
    const setCurrentSummary = useAppStore((s) => s.setCurrentSummary);
    const pronunciationScores = useAppStore((s) => s.pronunciationScores);

    const orchestratorRef = useRef<Orchestrator | null>(null);

    // Initialize orchestrator when scenario changes
    useEffect(() => {
        if (!scenario || !apiKeys.geminiKey || !userProfile) {
            orchestratorRef.current?.destroy();
            orchestratorRef.current = null;
            return;
        }

        orchestratorRef.current = new Orchestrator(
            apiKeys.geminiKey,
            scenario,
            userProfile,
            setOrchestratorStatus
        );

        // Add a system message to kick off the conversation
        addMessage({
            id: generateId(),
            role: 'system',
            content: `📍 ${scenario.title}\n${scenario.description}`,
            timestamp: Date.now(),
        });

        return () => {
            orchestratorRef.current?.destroy();
            orchestratorRef.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [scenario?.id]);

    // Send a message through the orchestrator
    const sendMessage = useCallback(
        async (text: string, confidence?: number) => {
            if (!orchestratorRef.current) return;

            // Add user message to state
            const userMsg: ChatMessage = {
                id: generateId(),
                role: 'user',
                content: text,
                timestamp: Date.now(),
                confidence,
            };
            addMessage(userMsg);

            try {
                // Process through orchestrator pipeline
                const responses = await orchestratorRef.current.processMessage(
                    text,
                    currentMessages
                );
                addMessages(responses);
            } catch (error) {
                console.error('Orchestrator error:', error);
                addMessage({
                    id: generateId(),
                    role: 'system',
                    content: `⚠️ Something went wrong: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again.`,
                    timestamp: Date.now(),
                });
                setOrchestratorStatus({
                    isThinking: false,
                    activeAgents: [],
                    statusText: '',
                });
            }
        },
        [addMessage, addMessages, currentMessages, setOrchestratorStatus]
    );

    // Generate end-of-session summary
    const endSession = useCallback(async () => {
        if (!orchestratorRef.current) return;

        try {
            const avgConfidence =
                pronunciationScores.length > 0
                    ? pronunciationScores.reduce((a, b) => a + b, 0) / pronunciationScores.length
                    : 0.75; // Default confidence if no voice input was used

            const summary = await orchestratorRef.current.generateSummary(
                currentMessages,
                avgConfidence
            );
            setCurrentSummary(summary);
        } catch (error) {
            console.error('Summary generation error:', error);
            setCurrentSummary({
                grammarNotes: ['Session ended.'],
                vocabHighlights: [],
                idiomExplanations: [],
                culturalTips: [],
                pronunciationScore: 75,
                overallFeedback: 'Great practice session! Keep up the good work.',
            });
        }
    }, [currentMessages, pronunciationScores, setCurrentSummary]);

    return {
        sendMessage,
        endSession,
    };
}
