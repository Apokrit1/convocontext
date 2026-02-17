'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { useAppStore } from '@/lib/store';
import { generateScenario } from '@/lib/orchestrator';
import { QUICK_SCENARIOS } from '@/lib/types';
import type { Scenario } from '@/lib/types';
import { PersonaCard } from './PersonaCard';

interface ScenarioCreatorProps {
    onStartConversation: (scenario: Scenario) => void;
}

export function ScenarioCreator({ onStartConversation }: ScenarioCreatorProps) {
    const userProfile = useAppStore((s) => s.userProfile);
    const apiKeys = useAppStore((s) => s.apiKeys);

    const [customPrompt, setCustomPrompt] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedScenario, setGeneratedScenario] = useState<Scenario | null>(null);
    const [mode, setMode] = useState<'one-on-one' | 'group'>('group');
    const [error, setError] = useState('');

    const handleGenerate = async (prompt: string) => {
        if (!userProfile || !apiKeys.geminiKey) return;
        setIsGenerating(true);
        setError('');
        setGeneratedScenario(null);

        try {
            const scenario = await generateScenario(
                apiKeys.geminiKey,
                prompt,
                userProfile,
                mode
            );
            setGeneratedScenario(scenario);
        } catch (err) {
            console.error('Scenario generation failed:', err);
            setError(
                err instanceof Error
                    ? err.message
                    : 'Failed to generate scenario. Check your API key.'
            );
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="space-y-8">
            {/* Mode toggle */}
            <div className="flex items-center justify-center gap-2">
                <Button
                    variant={mode === 'one-on-one' ? 'default' : 'outline'}
                    onClick={() => setMode('one-on-one')}
                    className="rounded-full"
                    size="sm"
                >
                    👤 1:1 Conversation
                </Button>
                <Button
                    variant={mode === 'group' ? 'default' : 'outline'}
                    onClick={() => setMode('group')}
                    className="rounded-full"
                    size="sm"
                >
                    👥 Group Chat (2-4)
                </Button>
            </div>

            {/* Quick-start buttons */}
            <div className="space-y-3">
                <h3 className="text-sm font-medium text-muted-foreground text-center">
                    Quick Start
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {QUICK_SCENARIOS.map((qs) => (
                        <Button
                            key={qs.prompt}
                            variant="outline"
                            className="h-auto py-3 px-3 text-sm whitespace-normal text-left hover:bg-accent/50 hover:scale-[1.02] transition-all"
                            onClick={() => handleGenerate(qs.prompt)}
                            disabled={isGenerating}
                        >
                            {qs.label}
                        </Button>
                    ))}
                </div>
            </div>

            {/* Custom prompt */}
            <div className="space-y-3">
                <h3 className="text-sm font-medium text-muted-foreground text-center">
                    Or describe your own scenario
                </h3>
                <div className="flex gap-2">
                    <Input
                        placeholder="e.g., Negotiating a salary at a startup interview..."
                        value={customPrompt}
                        onChange={(e) => setCustomPrompt(e.target.value)}
                        className="h-12 text-base"
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && customPrompt.trim()) {
                                handleGenerate(customPrompt.trim());
                            }
                        }}
                        disabled={isGenerating}
                    />
                    <Button
                        onClick={() => handleGenerate(customPrompt.trim())}
                        disabled={!customPrompt.trim() || isGenerating}
                        className="h-12 px-6 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white"
                    >
                        {isGenerating ? (
                            <span className="flex items-center gap-2">
                                <span className="animate-spin">⚡</span> Creating…
                            </span>
                        ) : (
                            'Generate'
                        )}
                    </Button>
                </div>
            </div>

            {/* Loading state */}
            {isGenerating && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center gap-3 py-8"
                >
                    <div className="relative">
                        <div className="w-16 h-16 rounded-full border-4 border-muted animate-spin border-t-primary" />
                    </div>
                    <p className="text-muted-foreground animate-pulse">
                        Gemini is crafting your scenario...
                    </p>
                </motion.div>
            )}

            {/* Error */}
            {error && (
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-destructive/10 text-destructive rounded-lg p-4 text-sm"
                >
                    ⚠️ {error}
                </motion.div>
            )}

            {/* Generated scenario preview */}
            {generatedScenario && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4"
                >
                    <Card className="border-2 border-primary/20 bg-gradient-to-br from-card to-accent/30">
                        <CardContent className="p-6 space-y-4">
                            <div>
                                <h3 className="text-xl font-bold">{generatedScenario.title}</h3>
                                <p className="text-muted-foreground mt-1">
                                    {generatedScenario.description}
                                </p>
                            </div>

                            <div className="space-y-2">
                                <h4 className="text-sm font-medium text-muted-foreground">Characters</h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {generatedScenario.personas.map((persona) => (
                                        <PersonaCard key={persona.id} persona={persona} compact />
                                    ))}
                                </div>
                            </div>

                            <div className="flex gap-3 pt-2">
                                <Button
                                    variant="outline"
                                    onClick={() => setGeneratedScenario(null)}
                                    className="flex-1"
                                >
                                    🔄 Regenerate
                                </Button>
                                <Button
                                    onClick={() => onStartConversation(generatedScenario)}
                                    className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-semibold"
                                >
                                    💬 Start Conversation
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>
            )}
        </div>
    );
}
