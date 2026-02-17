'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { useAppStore } from '@/lib/store';
import { ACCENT_OPTIONS, type AccentValue } from '@/lib/types';

interface VoiceControlsProps {
    onTranscript: (text: string, confidence: number) => void;
    disabled?: boolean;
}

export function VoiceControls({ onTranscript, disabled }: VoiceControlsProps) {
    const settings = useAppStore((s) => s.settings);
    const updateSettings = useAppStore((s) => s.updateSettings);
    const addPronunciationScore = useAppStore((s) => s.addPronunciationScore);

    const [isListening, setIsListening] = useState(false);
    const [interimText, setInterimText] = useState('');
    const recognitionRef = useRef<SpeechRecognition | null>(null);

    // Check browser support
    const speechSupported = typeof window !== 'undefined' && (
        'SpeechRecognition' in window || 'webkitSpeechRecognition' in window
    );

    const startListening = useCallback(() => {
        if (!speechSupported || isListening) return;

        const SpeechRecognitionAPI =
            (window as unknown as Record<string, typeof SpeechRecognition>).SpeechRecognition ||
            (window as unknown as Record<string, typeof SpeechRecognition>).webkitSpeechRecognition;

        const recognition = new SpeechRecognitionAPI();
        recognition.lang = settings.accent;
        recognition.interimResults = true;
        recognition.continuous = false;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => setIsListening(true);

        recognition.onresult = (event: SpeechRecognitionEvent) => {
            let finalTranscript = '';
            let finalConfidence = 0;
            let interimTranscript = '';

            for (let i = 0; i < event.results.length; i++) {
                const result = event.results[i];
                if (result.isFinal) {
                    finalTranscript += result[0].transcript;
                    finalConfidence = result[0].confidence;
                } else {
                    interimTranscript += result[0].transcript;
                }
            }

            setInterimText(interimTranscript);

            if (finalTranscript) {
                addPronunciationScore(finalConfidence);
                onTranscript(finalTranscript.trim(), finalConfidence);
                setInterimText('');
            }
        };

        recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
            console.error('Speech recognition error:', event.error);
            setIsListening(false);
            setInterimText('');
        };

        recognition.onend = () => {
            setIsListening(false);
        };

        recognitionRef.current = recognition;
        recognition.start();
    }, [speechSupported, isListening, settings.accent, onTranscript, addPronunciationScore]);

    const stopListening = useCallback(() => {
        if (recognitionRef.current) {
            recognitionRef.current.stop();
            recognitionRef.current = null;
        }
        setIsListening(false);
        setInterimText('');
    }, []);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (recognitionRef.current) {
                recognitionRef.current.stop();
            }
        };
    }, []);

    return (
        <div className="flex items-center gap-2">
            {/* Mic button */}
            {speechSupported && (
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            variant={isListening ? 'destructive' : 'outline'}
                            size="icon"
                            onClick={isListening ? stopListening : startListening}
                            disabled={disabled}
                            className={`relative h-10 w-10 rounded-full transition-all ${isListening ? 'animate-pulse shadow-lg shadow-destructive/30' : ''
                                }`}
                            aria-label={isListening ? 'Stop recording' : 'Start voice input'}
                        >
                            {isListening ? (
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                                    <rect x="6" y="6" width="12" height="12" rx="2" />
                                </svg>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                                    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                                    <line x1="12" x2="12" y1="19" y2="22" />
                                </svg>
                            )}
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                        {isListening ? 'Click to stop recording' : 'Click to speak'}
                    </TooltipContent>
                </Tooltip>
            )}

            {/* Interim text display */}
            {interimText && (
                <span className="text-sm text-muted-foreground italic animate-pulse max-w-[200px] truncate">
                    {interimText}…
                </span>
            )}

            {/* Accent selector */}
            <Select
                value={settings.accent}
                onValueChange={(v) => updateSettings({ accent: v as AccentValue })}
            >
                <SelectTrigger className="w-[130px] h-9 text-xs" aria-label="Select accent">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {ACCENT_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value} className="text-xs">
                            {opt.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>

            {/* Auto-speak toggle */}
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button
                        variant={settings.autoSpeak ? 'default' : 'outline'}
                        size="icon"
                        className="h-9 w-9"
                        onClick={() => updateSettings({ autoSpeak: !settings.autoSpeak })}
                        aria-label={settings.autoSpeak ? 'Disable auto-speak' : 'Enable auto-speak'}
                    >
                        {settings.autoSpeak ? '🔊' : '🔇'}
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                    {settings.autoSpeak ? 'Auto-speak is ON' : 'Auto-speak is OFF'}
                </TooltipContent>
            </Tooltip>
        </div>
    );
}

/**
 * Speak text aloud using the browser's SpeechSynthesis API.
 * Uses the selected accent from settings.
 */
export function speakText(text: string, accent: AccentValue): void {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = accent;
    utterance.rate = 0.9;
    utterance.pitch = 1;

    // Try to find a matching voice
    const voices = window.speechSynthesis.getVoices();
    const matchingVoice = voices.find((v) => v.lang.startsWith(accent));
    if (matchingVoice) {
        utterance.voice = matchingVoice;
    }

    window.speechSynthesis.speak(utterance);
}
