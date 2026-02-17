'use client';

import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAppStore } from '@/lib/store';
import { formatDate, truncate } from '@/lib/utils';

interface HistoryListProps {
    onViewConversation: (sessionId: string) => void;
}

export function HistoryList({ onViewConversation }: HistoryListProps) {
    const history = useAppStore((s) => s.history);
    const deleteSession = useAppStore((s) => s.deleteSession);

    if (history.length === 0) {
        return (
            <div className="text-center py-8 text-muted-foreground">
                <p className="text-4xl mb-2">📭</p>
                <p className="text-sm">No saved conversations yet.</p>
                <p className="text-xs mt-1">Your completed sessions will appear here.</p>
            </div>
        );
    }

    return (
        <ScrollArea className="h-[300px]">
            <div className="space-y-2 pr-4">
                {history.map((session, i) => (
                    <motion.div
                        key={session.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                    >
                        <Card className="p-3 hover:shadow-md transition-all group cursor-pointer"
                            onClick={() => onViewConversation(session.id)}
                        >
                            <div className="flex items-start gap-3">
                                <div className="flex -space-x-1">
                                    {session.scenario.personas.slice(0, 3).map((p) => (
                                        <span key={p.id} className="text-lg">{p.emoji}</span>
                                    ))}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-sm truncate">
                                        {session.scenario.title}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {formatDate(session.startedAt)} · {session.messages.length} messages
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-0.5 truncate">
                                        {truncate(session.scenario.description, 80)}
                                    </p>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        deleteSession(session.id);
                                    }}
                                    aria-label="Delete conversation"
                                >
                                    🗑️
                                </Button>
                            </div>
                        </Card>
                    </motion.div>
                ))}
            </div>
        </ScrollArea>
    );
}
