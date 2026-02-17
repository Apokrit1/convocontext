'use client';

import { motion } from 'framer-motion';
import type { Persona } from '@/lib/types';

interface PersonaCardProps {
    persona: Persona;
    compact?: boolean;
    isActive?: boolean;
    isSpeaking?: boolean;
}

export function PersonaCard({
    persona,
    compact = false,
    isActive = false,
    isSpeaking = false,
}: PersonaCardProps) {
    if (compact) {
        return (
            <div className="flex items-center gap-3 rounded-lg border bg-card p-3 transition-all hover:shadow-sm">
                <span className="text-2xl">{persona.emoji}</span>
                <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{persona.name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                        {persona.role} · {persona.age}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <motion.div
            className={`flex items-start gap-3 rounded-xl border p-4 transition-all ${isActive
                    ? 'border-primary/50 bg-primary/5 shadow-md'
                    : 'bg-card hover:shadow-sm'
                }`}
            animate={isSpeaking ? { scale: [1, 1.02, 1] } : {}}
            transition={{ repeat: Infinity, duration: 1.5 }}
        >
            <div className="relative">
                <span className="text-3xl">{persona.emoji}</span>
                {isSpeaking && (
                    <motion.div
                        className="absolute -bottom-1 -right-1 w-3 h-3 rounded-full bg-green-500"
                        animate={{ scale: [1, 1.3, 1] }}
                        transition={{ repeat: Infinity, duration: 0.8 }}
                    />
                )}
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                    <p className="font-semibold truncate">{persona.name}</p>
                    <span className="text-xs text-muted-foreground">{persona.age}</span>
                </div>
                <p className="text-sm text-muted-foreground">{persona.role}</p>
                <p className="text-xs text-muted-foreground/70 mt-1 line-clamp-2">
                    {persona.personality}
                </p>
            </div>
        </motion.div>
    );
}
