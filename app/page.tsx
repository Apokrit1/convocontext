'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/lib/store';
import { OnboardingForm } from '@/components/OnboardingForm';
import { ScenarioCreator } from '@/components/ScenarioCreator';
import { HistoryList } from '@/components/HistoryList';
import { ThemeToggle } from '@/components/ThemeProvider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import type { Scenario, ConversationSession } from '@/lib/types';
import { useRouter } from 'next/navigation';

export default function HomePage() {
  const router = useRouter();
  const userProfile = useAppStore((s) => s.userProfile);
  const setUserProfile = useAppStore((s) => s.setUserProfile);
  const apiKeys = useAppStore((s) => s.apiKeys);
  const setCurrentScenario = useAppStore((s) => s.setCurrentScenario);
  const clearCurrentMessages = useAppStore((s) => s.clearCurrentMessages);
  const clearPronunciationScores = useAppStore((s) => s.clearPronunciationScores);
  const setCurrentSummary = useAppStore((s) => s.setCurrentSummary);
  const history = useAppStore((s) => s.history);
  const [viewingSession, setViewingSession] = useState<ConversationSession | null>(null);

  const handleStartConversation = (scenario: Scenario) => {
    clearCurrentMessages();
    clearPronunciationScores();
    setCurrentSummary(null);
    setCurrentScenario(scenario);
    router.push('/conversation');
  };

  const handleViewConversation = (sessionId: string) => {
    const session = history.find((s) => s.id === sessionId);
    if (session) setViewingSession(session);
  };

  // Not onboarded yet
  if (!userProfile || !apiKeys.geminiKey) {
    return (
      <main className="min-h-screen flex flex-col">
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <h1 className="text-5xl font-bold bg-gradient-to-r from-violet-600 via-indigo-500 to-purple-600 bg-clip-text text-transparent mb-3">
              ConvoContext
            </h1>
            <p className="text-lg text-muted-foreground max-w-md">
              Practice English with AI characters in immersive, real-world scenarios
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="w-full max-w-lg"
          >
            <OnboardingForm />
          </motion.div>
        </div>

        <footer className="flex items-center justify-center gap-2 p-4 text-xs text-muted-foreground">
          <ThemeToggle />
        </footer>
      </main>
    );
  }

  // Onboarded — show scenario creator + history
  return (
    <main className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold bg-gradient-to-r from-violet-600 to-indigo-500 bg-clip-text text-transparent">
              ConvoContext
            </h1>
            <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
              {userProfile.cefr}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground hidden sm:inline">
              Hi, {userProfile.name} 👋
            </span>
            <ThemeToggle />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setUserProfile(null as unknown as typeof userProfile)}
              className="text-xs text-muted-foreground"
            >
              ⚙️ Reset
            </Button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-8">
        <Tabs defaultValue="new" className="w-full">
          <TabsList className="grid w-full grid-cols-2 max-w-xs mx-auto mb-8">
            <TabsTrigger value="new">✨ New Session</TabsTrigger>
            <TabsTrigger value="history">
              📚 History {history.length > 0 && `(${history.length})`}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="new">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1 }}
            >
              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold mb-1">Create a Scenario</h2>
                <p className="text-muted-foreground text-sm">
                  Choose a quick-start or describe your own conversation situation
                </p>
              </div>
              <ScenarioCreator onStartConversation={handleStartConversation} />
            </motion.div>
          </TabsContent>

          <TabsContent value="history">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold mb-1">Your Conversations</h2>
                <p className="text-muted-foreground text-sm">
                  Review your past practice sessions
                </p>
              </div>
              <HistoryList onViewConversation={handleViewConversation} />
            </motion.div>
          </TabsContent>
        </Tabs>

        {/* How to test section */}
        <Separator className="my-12" />
        <div className="text-center space-y-4 pb-8">
          <h3 className="text-lg font-semibold text-muted-foreground">
            💡 How to Test — Try These Scenarios
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto text-left">
            {[
              {
                title: '1. Coffee Shop Order',
                desc: 'Order a complex drink at a specialty coffee shop. The barista will ask about milk, size, and extras.',
              },
              {
                title: '2. Tech Job Interview',
                desc: 'Practice for a software engineering interview. You\'ll meet the hiring manager and a team lead.',
              },
              {
                title: '3. Airport Emergency',
                desc: 'Your flight is cancelled. Navigate rebooking with airline staff while keeping calm.',
              },
              {
                title: '4. Dinner Party',
                desc: 'Meet 3 new people at a dinner party. Make small talk, share stories, and find common interests.',
              },
              {
                title: '5. Doctor\'s Appointment',
                desc: 'Describe symptoms to a doctor and understand their diagnosis and treatment recommendations.',
              },
            ].map((scenario) => (
              <div
                key={scenario.title}
                className="rounded-lg border p-3 bg-card/50 hover:bg-card transition-colors"
              >
                <p className="font-medium text-sm">{scenario.title}</p>
                <p className="text-xs text-muted-foreground mt-1">{scenario.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Session viewer overlay */}
      <AnimatePresence>
        {viewingSession && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-background/90 backdrop-blur-sm overflow-y-auto"
          >
            <div className="max-w-2xl mx-auto px-4 py-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold">{viewingSession.scenario.title}</h2>
                  <p className="text-sm text-muted-foreground">
                    {viewingSession.messages.length} messages
                  </p>
                </div>
                <Button variant="outline" onClick={() => setViewingSession(null)}>
                  ✕ Close
                </Button>
              </div>
              <div className="space-y-3">
                {viewingSession.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${msg.role === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : msg.role === 'feedback'
                            ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 text-center text-xs'
                            : msg.role === 'system'
                              ? 'bg-muted/50 text-center text-xs text-muted-foreground'
                              : 'bg-muted'
                        }`}
                    >
                      {msg.personaEmoji && (
                        <span className="text-xs font-medium">
                          {msg.personaEmoji} {msg.personaName}:{' '}
                        </span>
                      )}
                      {msg.content}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
