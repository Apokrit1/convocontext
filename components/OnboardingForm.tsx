'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { useAppStore } from '@/lib/store';
import { INTEREST_TAGS, type CEFRLevel, type InterestTag } from '@/lib/types';

export function OnboardingForm() {
    const setUserProfile = useAppStore((s) => s.setUserProfile);
    const apiKeys = useAppStore((s) => s.apiKeys);
    const setApiKeys = useAppStore((s) => s.setApiKeys);

    const [name, setName] = useState('');
    const [cefr, setCefr] = useState<CEFRLevel>('B1');
    const [interests, setInterests] = useState<InterestTag[]>([]);
    const [geminiKey, setGeminiKey] = useState(apiKeys.geminiKey || '');
    const [oxfordAppId, setOxfordAppId] = useState(apiKeys.oxfordAppId || '');
    const [oxfordAppKey, setOxfordAppKey] = useState(apiKeys.oxfordAppKey || '');
    const [step, setStep] = useState(0);

    const toggleInterest = (tag: InterestTag) => {
        setInterests((prev) =>
            prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
        );
    };

    const handleSubmit = () => {
        if (!name.trim() || !geminiKey.trim() || interests.length === 0) return;
        setApiKeys({
            geminiKey: geminiKey.trim(),
            oxfordAppId: oxfordAppId.trim() || undefined,
            oxfordAppKey: oxfordAppKey.trim() || undefined,
        });
        setUserProfile({
            name: name.trim(),
            cefr,
            interests,
        });
    };

    const cefrDescriptions: Record<CEFRLevel, string> = {
        A2: 'Elementary — I can understand simple sentences and frequently-used expressions.',
        B1: 'Intermediate — I can deal with most situations likely to arise whilst travelling.',
        B2: 'Upper-Intermediate — I can interact with a degree of fluency and spontaneity.',
        C1: 'Advanced — I can express ideas fluently and spontaneously without much searching.',
        C2: 'Mastery — I can express myself spontaneously, very fluently and precisely.',
    };

    const canProceedStep0 = name.trim().length > 0;
    const canProceedStep1 = interests.length >= 1;
    const canFinish = geminiKey.trim().length > 0;

    return (
        <div className="w-full max-w-lg mx-auto">
            <AnimatePresence mode="wait">
                {step === 0 && (
                    <motion.div
                        key="step0"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="space-y-6"
                    >
                        <div className="space-y-2">
                            <h2 className="text-2xl font-bold">What&apos;s your name?</h2>
                            <p className="text-muted-foreground">We&apos;ll use this in conversations.</p>
                        </div>
                        <Input
                            placeholder="Enter your name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="text-lg h-12"
                            autoFocus
                            onKeyDown={(e) => e.key === 'Enter' && canProceedStep0 && setStep(1)}
                        />
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Your English level (CEFR)</label>
                            <Select value={cefr} onValueChange={(v) => setCefr(v as CEFRLevel)}>
                                <SelectTrigger className="h-12">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {(['A2', 'B1', 'B2', 'C1', 'C2'] as CEFRLevel[]).map((level) => (
                                        <SelectItem key={level} value={level}>
                                            <span className="font-semibold">{level}</span>
                                            <span className="text-muted-foreground ml-2 text-xs">
                                                {cefrDescriptions[level].split('—')[0]}
                                            </span>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground">{cefrDescriptions[cefr]}</p>
                        </div>
                        <Button
                            onClick={() => setStep(1)}
                            disabled={!canProceedStep0}
                            className="w-full h-12 text-base font-semibold"
                            size="lg"
                        >
                            Continue →
                        </Button>
                    </motion.div>
                )}

                {step === 1 && (
                    <motion.div
                        key="step1"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="space-y-6"
                    >
                        <div className="space-y-2">
                            <h2 className="text-2xl font-bold">What are you into?</h2>
                            <p className="text-muted-foreground">
                                Pick at least 3 interests — we&apos;ll build scenarios around them.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {INTEREST_TAGS.map((tag) => {
                                const selected = interests.includes(tag);
                                const emoji: Record<string, string> = {
                                    travel: '✈️', business: '💼', food: '🍜', gaming: '🎮',
                                    dating: '💕', sports: '⚽', tech: '💻', music: '🎵',
                                    movies: '🎬', science: '🔬', fashion: '👗', health: '💪',
                                    art: '🎨', pets: '🐾', books: '📚',
                                };
                                return (
                                    <Badge
                                        key={tag}
                                        variant={selected ? 'default' : 'outline'}
                                        className={`cursor-pointer select-none text-sm px-4 py-2 transition-all hover:scale-105 ${selected
                                                ? 'bg-primary text-primary-foreground shadow-md'
                                                : 'hover:bg-accent'
                                            }`}
                                        onClick={() => toggleInterest(tag)}
                                    >
                                        <span className="mr-1">{emoji[tag]}</span>
                                        {tag.charAt(0).toUpperCase() + tag.slice(1)}
                                    </Badge>
                                );
                            })}
                        </div>
                        <div className="flex gap-3">
                            <Button variant="outline" onClick={() => setStep(0)} className="h-12">
                                ← Back
                            </Button>
                            <Button
                                onClick={() => setStep(2)}
                                disabled={!canProceedStep1}
                                className="flex-1 h-12 text-base font-semibold"
                                size="lg"
                            >
                                Continue →
                            </Button>
                        </div>
                    </motion.div>
                )}

                {step === 2 && (
                    <motion.div
                        key="step2"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="space-y-6"
                    >
                        <div className="space-y-2">
                            <h2 className="text-2xl font-bold">Connect your AI</h2>
                            <p className="text-muted-foreground">
                                Paste your Gemini API key to power the conversations.
                                {' '}
                                <a
                                    href="https://aistudio.google.com/apikey"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary underline hover:no-underline"
                                >
                                    Get a free key →
                                </a>
                            </p>
                        </div>
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">
                                    Gemini API Key <span className="text-destructive">*</span>
                                </label>
                                <Input
                                    type="password"
                                    placeholder="AIza..."
                                    value={geminiKey}
                                    onChange={(e) => setGeminiKey(e.target.value)}
                                    className="h-12 font-mono text-sm"
                                    autoFocus
                                />
                            </div>
                            <div className="pt-2 space-y-4">
                                <p className="text-sm text-muted-foreground">
                                    📖 Oxford Dictionary (optional — free API as fallback)
                                </p>
                                <div className="grid grid-cols-2 gap-3">
                                    <Input
                                        type="password"
                                        placeholder="Oxford App ID"
                                        value={oxfordAppId}
                                        onChange={(e) => setOxfordAppId(e.target.value)}
                                        className="h-10 text-sm"
                                    />
                                    <Input
                                        type="password"
                                        placeholder="Oxford App Key"
                                        value={oxfordAppKey}
                                        onChange={(e) => setOxfordAppKey(e.target.value)}
                                        className="h-10 text-sm"
                                    />
                                </div>
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <Button variant="outline" onClick={() => setStep(1)} className="h-12">
                                ← Back
                            </Button>
                            <Button
                                onClick={handleSubmit}
                                disabled={!canFinish}
                                className="flex-1 h-12 text-base font-semibold bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white"
                                size="lg"
                            >
                                🚀 Start Learning
                            </Button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Step indicators */}
            <div className="flex justify-center gap-2 mt-8">
                {[0, 1, 2].map((s) => (
                    <div
                        key={s}
                        className={`h-2 rounded-full transition-all duration-300 ${s === step ? 'w-8 bg-primary' : s < step ? 'w-2 bg-primary/50' : 'w-2 bg-muted'
                            }`}
                    />
                ))}
            </div>
        </div>
    );
}
