'use client';

import { useRef, useEffect, useCallback, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAppStore } from '@/lib/store';
import type { ChatMessage, Persona, OrchestratorStatus } from '@/lib/types';
import { PersonaCard } from './PersonaCard';
import { VoiceControls, speakText } from './VoiceControls';

interface ConversationUIProps {
    personas: Persona[];
    onSendMessage: (text: string, confidence?: number) => void;
    onEndSession: () => void;
    orchestratorStatus: OrchestratorStatus;
}

export function ConversationUI({
    personas,
    onSendMessage,
    onEndSession,
    orchestratorStatus,
}: ConversationUIProps) {
    const messages = useAppStore((s) => s.currentMessages);
    const settings = useAppStore((s) => s.settings);
    const setSelectedWord = useAppStore((s) => s.setSelectedWord);

    const [inputText, setInputText] = useState('');
    const [showSidebar, setShowSidebar] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Auto-scroll to bottom on new messages
    useEffect(() => {
        if (scrollRef.current) {
            const el = scrollRef.current;
            el.scrollTop = el.scrollHeight;
        }
    }, [messages, orchestratorStatus.isThinking]);

    // Auto-speak persona responses
    useEffect(() => {
        if (!settings.autoSpeak || messages.length === 0) return;
        const lastMsg = messages[messages.length - 1];
        if (lastMsg.role === 'persona') {
            speakText(lastMsg.content, settings.accent);
        }
    }, [messages, settings.autoSpeak, settings.accent]);

    const handleSend = useCallback(() => {
        const text = inputText.trim();
        if (!text || orchestratorStatus.isThinking) return;
        onSendMessage(text);
        setInputText('');
        inputRef.current?.focus();
    }, [inputText, orchestratorStatus.isThinking, onSendMessage]);

    const handleVoiceTranscript = useCallback(
        (text: string, confidence: number) => {
            onSendMessage(text, confidence);
        },
        [onSendMessage]
    );

    const handleWordClick = (word: string) => {
        // Clean the word of punctuation
        const cleaned = word.replace(/[^a-zA-Z'-]/g, '').toLowerCase();
        if (cleaned.length > 1) {
            setSelectedWord(cleaned);
        }
    };

    return (
        <div className="flex h-[calc(100vh-64px)] overflow-hidden">
            {/* Sidebar — character list */}
            <div
                className={`${showSidebar ? 'block' : 'hidden'
                    } md:block w-64 border-r bg-card/50 p-3 space-y-2 overflow-y-auto flex-shrink-0`}
            >
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1 mb-3">
                    Characters
                </h3>
                {personas.map((persona) => {
                    const isSpeaking = orchestratorStatus.activeAgents.some((a) =>
                        a.includes(persona.name)
                    );
                    return (
                        <PersonaCard
                            key={persona.id}
                            persona={persona}
                            isActive={isSpeaking}
                            isSpeaking={isSpeaking}
                        />
                    );
                })}

                <div className="pt-4">
                    <Button
                        variant="outline"
                        size="sm"
                        className="w-full text-destructive hover:text-destructive"
                        onClick={onEndSession}
                    >
                        ⏹ End Session
                    </Button>
                </div>
            </div>

            {/* Main conversation area */}
            <div className="flex-1 flex flex-col min-w-0">
                {/* Mobile header */}
                <div className="md:hidden flex items-center justify-between px-3 py-2 border-b bg-card/50">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowSidebar(!showSidebar)}
                    >
                        {showSidebar ? '✕' : '👥'} Characters
                    </Button>
                    <div className="flex -space-x-1">
                        {personas.slice(0, 4).map((p) => (
                            <span key={p.id} className="text-lg">{p.emoji}</span>
                        ))}
                    </div>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={onEndSession}
                    >
                        End
                    </Button>
                </div>

                {/* Messages */}
                <ScrollArea className="flex-1 px-4 py-3" ref={scrollRef}>
                    <div className="max-w-2xl mx-auto space-y-3">
                        <AnimatePresence initial={false}>
                            {messages.map((message) => (
                                <MessageBubble
                                    key={message.id}
                                    message={message}
                                    onWordClick={handleWordClick}
                                />
                            ))}
                        </AnimatePresence>

                        {/* Thinking indicator */}
                        {orchestratorStatus.isThinking && (
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="flex items-center gap-2 text-sm text-muted-foreground py-2 px-3 rounded-lg bg-muted/50"
                            >
                                <div className="flex gap-1">
                                    <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '0ms' }} />
                                    <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '150ms' }} />
                                    <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '300ms' }} />
                                </div>
                                <span className="animate-pulse">{orchestratorStatus.statusText}</span>
                            </motion.div>
                        )}
                    </div>
                </ScrollArea>

                {/* Input area */}
                <div className="border-t bg-card/50 p-3">
                    <div className="max-w-2xl mx-auto space-y-2">
                        {/* Voice controls */}
                        <div className="flex items-center justify-between">
                            <VoiceControls
                                onTranscript={handleVoiceTranscript}
                                disabled={orchestratorStatus.isThinking}
                            />
                        </div>

                        {/* Text input */}
                        <div className="flex gap-2">
                            <Input
                                ref={inputRef}
                                placeholder="Type your message…"
                                value={inputText}
                                onChange={(e) => setInputText(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                disabled={orchestratorStatus.isThinking}
                                className="h-11 text-base"
                                autoFocus
                            />
                            <Button
                                onClick={handleSend}
                                disabled={!inputText.trim() || orchestratorStatus.isThinking}
                                className="h-11 px-5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white"
                            >
                                Send
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ── Message Bubble Component ────────────────────────────────

function MessageBubble({
    message,
    onWordClick,
}: {
    message: ChatMessage;
    onWordClick: (word: string) => void;
}) {
    const isUser = message.role === 'user';
    const isFeedback = message.role === 'feedback';

    if (isFeedback) {
        return (
            <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-center"
            >
                <div className="inline-flex items-center gap-2 text-xs bg-amber-500/10 text-amber-700 dark:text-amber-400 px-4 py-2 rounded-full border border-amber-500/20 max-w-[90%]">
                    <span>💡</span>
                    <span>{message.content}</span>
                </div>
            </motion.div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
        >
            <div className={`max-w-[85%] ${isUser ? 'order-1' : 'order-2'}`}>
                {!isUser && (
                    <div className="flex items-center gap-1.5 mb-1 ml-1">
                        <span className="text-sm">{message.personaEmoji}</span>
                        <span className="text-xs font-medium text-muted-foreground">
                            {message.personaName}
                        </span>
                    </div>
                )}
                <div
                    className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${isUser
                            ? 'bg-primary text-primary-foreground rounded-br-md'
                            : 'bg-muted rounded-bl-md'
                        }`}
                >
                    <ClickableText text={message.content} onWordClick={onWordClick} isUser={isUser} />
                </div>
                {message.confidence !== undefined && (
                    <p className="text-[10px] text-muted-foreground/60 mt-0.5 mr-1 text-right">
                        confidence: {(message.confidence * 100).toFixed(0)}%
                    </p>
                )}
            </div>
        </motion.div>
    );
}

// ── Clickable text for dictionary lookup ─────────────────────

function ClickableText({
    text,
    onWordClick,
    isUser,
}: {
    text: string;
    onWordClick: (word: string) => void;
    isUser: boolean;
}) {
    // Split text into words while preserving whitespace and punctuation
    const parts = text.split(/(\s+)/);

    return (
        <span>
            {parts.map((part, i) => {
                const isWord = /[a-zA-Z]/.test(part);
                if (!isWord) return <span key={i}>{part}</span>;

                return (
                    <span
                        key={i}
                        onClick={() => onWordClick(part)}
                        className={`cursor-pointer transition-colors rounded-sm px-0.5 -mx-0.5 ${isUser
                                ? 'hover:bg-primary-foreground/20'
                                : 'hover:bg-primary/10'
                            }`}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => e.key === 'Enter' && onWordClick(part)}
                        aria-label={`Look up "${part}"`}
                    >
                        {part}
                    </span>
                );
            })}
        </span>
    );
}
