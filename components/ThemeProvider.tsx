'use client';

import { useEffect, useState } from 'react';
import { useAppStore } from '@/lib/store';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const settings = useAppStore((s) => s.settings);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!mounted) return;

        const root = document.documentElement;
        const theme = settings.theme;

        if (theme === 'system') {
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            root.classList.toggle('dark', prefersDark);

            const listener = (e: MediaQueryListEvent) => {
                root.classList.toggle('dark', e.matches);
            };
            const mq = window.matchMedia('(prefers-color-scheme: dark)');
            mq.addEventListener('change', listener);
            return () => mq.removeEventListener('change', listener);
        } else {
            root.classList.toggle('dark', theme === 'dark');
        }
    }, [settings.theme, mounted]);

    return <>{children}</>;
}

export function ThemeToggle() {
    const settings = useAppStore((s) => s.settings);
    const updateSettings = useAppStore((s) => s.updateSettings);

    const cycleTheme = () => {
        const order: Array<'light' | 'dark' | 'system'> = ['light', 'dark', 'system'];
        const currentIdx = order.indexOf(settings.theme);
        const next = order[(currentIdx + 1) % order.length];
        updateSettings({ theme: next });
    };

    const icon = settings.theme === 'dark' ? '🌙' : settings.theme === 'light' ? '☀️' : '💻';
    const label = settings.theme === 'dark' ? 'Dark' : settings.theme === 'light' ? 'Light' : 'System';

    return (
        <button
            onClick={cycleTheme}
            className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium hover:bg-accent transition-colors"
            aria-label={`Current theme: ${label}. Click to change.`}
        >
            <span className="text-base">{icon}</span>
            <span className="hidden sm:inline text-muted-foreground">{label}</span>
        </button>
    );
}
