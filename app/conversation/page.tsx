'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/lib/store';
import { useOrchestrator } from '@/components/Orchestrator';
import { ConversationUI } from '@/components/ConversationUI';
import { OxfordLookup } from '@/components/OxfordLookup';
import { SessionSummaryView } from '@/components/SessionSummary';
import { ThemeToggle } from '@/components/ThemeProvider';
import { Button } from '@/components/ui/button';
import { generateId } from '@/lib/utils';
import type { ConversationSession } from '@/lib/types';

export default function ConversationPage() {
    const router = useRouter();

    const currentScenario = useAppStore((s) => s.currentScenario);
    const currentMessages = useAppStore((s) => s.currentMessages);
    const currentSummary = useAppStore((s) => s.currentSummary);
    const orchestratorStatus = useAppStore((s) => s.orchestratorStatus);
    const setCurrentSummary = useAppStore((s) => s.setCurrentSummary);
    const saveSession = useAppStore((s) => s.saveSession);
    const resetSession = useAppStore((s) => s.resetSession);

    const [isSaved, setIsSaved] = useState(false);

    const { sendMessage, endSession } = useOrchestrator(currentScenario);

    // Redirect if no scenario is set
    useEffect(() => {
        if (!currentScenario) {
            router.push('/');
        }
    }, [currentScenario, router]);

    if (!currentScenario) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <p className="text-muted-foreground">Redirecting…</p>
            </div>
        );
    }

    const handleEndSession = async () => {
        await endSession();
    };

    const handleSaveSession = () => {
        const session: ConversationSession = {
            id: generateId(),
            scenario: currentScenario,
            messages: currentMessages,
            summary: currentSummary || undefined,
            startedAt: currentMessages[0]?.timestamp || Date.now(),
            endedAt: Date.now(),
        };
        saveSession(session);
        setIsSaved(true);
    };

    const handleCloseSummary = () => {
        resetSession();
        router.push('/');
    };

    return (
        <div className="min-h-screen flex flex-col">
            {/* Top bar */}
            <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
                <div className="flex items-center justify-between px-4 py-2">
                    <div className="flex items-center gap-3 min-w-0">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                resetSession();
                                router.push('/');
                            }}
                            className="flex-shrink-0"
                        >
                            ← Back
                        </Button>
                        <div className="min-w-0">
                            <h1 className="text-sm font-semibold truncate">
                                {currentScenario.title}
                            </h1>
                            <p className="text-xs text-muted-foreground truncate hidden sm:block">
                                {currentScenario.description}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                        <div className="hidden sm:flex -space-x-1 mr-2">
                            {currentScenario.personas.map((p) => (
                                <span key={p.id} className="text-lg" title={p.name}>
                                    {p.emoji}
                                </span>
                            ))}
                        </div>
                        <ThemeToggle />
                    </div>
                </div>
            </header>

            {/* Conversation */}
            <div className="flex-1">
                <ConversationUI
                    personas={currentScenario.personas}
                    onSendMessage={sendMessage}
                    onEndSession={handleEndSession}
                    orchestratorStatus={orchestratorStatus}
                />
            </div>

            {/* Oxford lookup sheet */}
            <OxfordLookup />

            {/* Session summary overlay */}
            {currentSummary && (
                <SessionSummaryView
                    summary={currentSummary}
                    onSave={handleSaveSession}
                    onClose={handleCloseSummary}
                    isSaved={isSaved}
                />
            )}
        </div>
    );
}
