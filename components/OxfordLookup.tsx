'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useAppStore } from '@/lib/store';
import { lookupWord } from '@/lib/oxford';
import type { DictionaryResult } from '@/lib/types';

export function OxfordLookup() {
    const selectedWord = useAppStore((s) => s.selectedWord);
    const setSelectedWord = useAppStore((s) => s.setSelectedWord);
    const apiKeys = useAppStore((s) => s.apiKeys);

    const [result, setResult] = useState<DictionaryResult | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const doLookup = useCallback(async (word: string) => {
        setLoading(true);
        setError('');
        setResult(null);

        try {
            const data = await lookupWord(word, apiKeys.oxfordAppId, apiKeys.oxfordAppKey);
            if (data) {
                setResult(data);
            } else {
                setError(`No definition found for "${word}".`);
            }
        } catch (err) {
            console.error('Lookup error:', err);
            setError('Failed to look up word. Please try again.');
        } finally {
            setLoading(false);
        }
    }, [apiKeys.oxfordAppId, apiKeys.oxfordAppKey]);

    useEffect(() => {
        if (selectedWord) {
            doLookup(selectedWord);
        }
    }, [selectedWord, doLookup]);

    const playAudio = (url: string) => {
        const audio = new Audio(url);
        audio.play().catch(console.error);
    };

    return (
        <Sheet open={!!selectedWord} onOpenChange={(open) => !open && setSelectedWord(null)}>
            <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
                <SheetHeader>
                    <SheetTitle className="flex items-center gap-2">
                        📖 Dictionary Lookup
                    </SheetTitle>
                </SheetHeader>

                <div className="mt-6 space-y-4">
                    <AnimatePresence mode="wait">
                        {loading && (
                            <motion.div
                                key="loading"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="flex items-center gap-3 py-4"
                            >
                                <div className="w-5 h-5 rounded-full border-2 border-muted animate-spin border-t-primary" />
                                <span className="text-muted-foreground">
                                    Looking up &quot;{selectedWord}&quot;…
                                </span>
                            </motion.div>
                        )}

                        {error && (
                            <motion.div
                                key="error"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="text-muted-foreground text-sm py-4"
                            >
                                {error}
                            </motion.div>
                        )}

                        {result && (
                            <motion.div
                                key="result"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="space-y-4"
                            >
                                {/* Word header */}
                                <div className="space-y-1">
                                    <h3 className="text-2xl font-bold">{result.word}</h3>
                                    <div className="flex items-center gap-2">
                                        {result.phonetic && (
                                            <span className="text-muted-foreground text-sm font-mono">
                                                {result.phonetic}
                                            </span>
                                        )}
                                        {result.audioUrl && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => playAudio(result.audioUrl!)}
                                                className="h-7 px-2"
                                            >
                                                🔊 Play
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                <Separator />

                                {/* Meanings */}
                                {result.meanings.map((meaning, mi) => (
                                    <div key={mi} className="space-y-2">
                                        <span className="inline-block text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                                            {meaning.partOfSpeech}
                                        </span>
                                        <ol className="space-y-3 list-decimal list-inside">
                                            {meaning.definitions.map((def, di) => (
                                                <li key={di} className="text-sm">
                                                    <span>{def.definition}</span>
                                                    {def.example && (
                                                        <p className="mt-1 ml-5 text-xs text-muted-foreground italic border-l-2 border-muted pl-3">
                                                            &quot;{def.example}&quot;
                                                        </p>
                                                    )}
                                                </li>
                                            ))}
                                        </ol>
                                        {mi < result.meanings.length - 1 && <Separator />}
                                    </div>
                                ))}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </SheetContent>
        </Sheet>
    );
}
