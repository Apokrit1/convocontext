'use client';

import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import type { SessionSummary as SessionSummaryType } from '@/lib/types';

interface SessionSummaryProps {
    summary: SessionSummaryType;
    onSave: () => void;
    onClose: () => void;
    isSaved: boolean;
}

export function SessionSummaryView({
    summary,
    onSave,
    onClose,
    isSaved,
}: SessionSummaryProps) {
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4"
        >
            <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl border-2">
                <CardHeader className="space-y-1">
                    <CardTitle className="text-2xl flex items-center gap-2">
                        🎓 Session Summary
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">
                        Here&apos;s what you learned in this conversation
                    </p>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Overall feedback */}
                    <div className="bg-gradient-to-r from-emerald-500/10 to-teal-500/10 rounded-lg p-4 border border-emerald-500/20">
                        <p className="text-sm leading-relaxed">{summary.overallFeedback}</p>
                    </div>

                    {/* Pronunciation score */}
                    <div className="flex items-center gap-4">
                        <div className="relative w-16 h-16">
                            <svg viewBox="0 0 36 36" className="w-full h-full">
                                <path
                                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeOpacity="0.1"
                                    strokeWidth="3"
                                />
                                <path
                                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                    strokeDasharray={`${summary.pronunciationScore}, 100`}
                                    className="text-primary"
                                    strokeLinecap="round"
                                />
                            </svg>
                            <span className="absolute inset-0 flex items-center justify-center text-sm font-bold">
                                {Math.round(summary.pronunciationScore)}%
                            </span>
                        </div>
                        <div>
                            <p className="font-semibold">Pronunciation Confidence</p>
                            <p className="text-xs text-muted-foreground">
                                Based on speech recognition accuracy
                            </p>
                        </div>
                    </div>

                    <Separator />

                    {/* Grammar notes */}
                    {summary.grammarNotes.length > 0 && (
                        <SummarySection
                            title="📝 Grammar Notes"
                            items={summary.grammarNotes}
                            color="blue"
                        />
                    )}

                    {/* Vocabulary highlights */}
                    {summary.vocabHighlights.length > 0 && (
                        <SummarySection
                            title="📚 Vocabulary Highlights"
                            items={summary.vocabHighlights}
                            color="purple"
                        />
                    )}

                    {/* Idiom explanations */}
                    {summary.idiomExplanations.length > 0 && (
                        <SummarySection
                            title="💡 Idioms & Expressions"
                            items={summary.idiomExplanations}
                            color="amber"
                        />
                    )}

                    {/* Cultural tips */}
                    {summary.culturalTips.length > 0 && (
                        <SummarySection
                            title="🌍 Cultural Tips"
                            items={summary.culturalTips}
                            color="green"
                        />
                    )}

                    <Separator />

                    {/* Actions */}
                    <div className="flex gap-3">
                        <Button
                            variant="outline"
                            onClick={onClose}
                            className="flex-1"
                        >
                            Close
                        </Button>
                        <Button
                            onClick={onSave}
                            disabled={isSaved}
                            className="flex-1 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white"
                        >
                            {isSaved ? '✓ Saved' : '💾 Save to History'}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
}

function SummarySection({
    title,
    items,
    color,
}: {
    title: string;
    items: string[];
    color: string;
}) {
    const colorMap: Record<string, string> = {
        blue: 'bg-blue-500/10 border-blue-500/20',
        purple: 'bg-purple-500/10 border-purple-500/20',
        amber: 'bg-amber-500/10 border-amber-500/20',
        green: 'bg-green-500/10 border-green-500/20',
    };

    return (
        <div className="space-y-2">
            <h4 className="font-semibold text-sm">{title}</h4>
            <ul className="space-y-1.5">
                {items.map((item, i) => (
                    <motion.li
                        key={i}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className={`text-sm rounded-md p-2.5 border ${colorMap[color] || colorMap.blue}`}
                    >
                        {item}
                    </motion.li>
                ))}
            </ul>
        </div>
    );
}
