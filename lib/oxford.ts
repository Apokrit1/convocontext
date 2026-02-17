// ============================================================
// ConvoContext MVP — Oxford / Dictionary Lookup
// ============================================================
// Supports two APIs:
// 1. Oxford Learner's Dictionaries API (requires appId + appKey)
// 2. Free Dictionary API (https://dictionaryapi.dev) as fallback
// ============================================================

import type { DictionaryResult } from './types';

/**
 * Look up a word using the Oxford Learner's Dictionaries API.
 * Requires appId and appKey from https://developer.oxforddictionaries.com
 */
export async function lookupOxford(
    word: string,
    appId: string,
    appKey: string
): Promise<DictionaryResult | null> {
    try {
        const cleanWord = word.toLowerCase().trim().replace(/[^a-z'-]/g, '');
        if (!cleanWord) return null;

        const response = await fetch(
            `https://od-api-sandbox.oxforddictionaries.com/api/v2/entries/en-us/${encodeURIComponent(cleanWord)}`,
            {
                headers: {
                    app_id: appId,
                    app_key: appKey,
                    Accept: 'application/json',
                },
            }
        );

        if (!response.ok) return null;

        const data = await response.json();
        const lexEntry = data.results?.[0]?.lexicalEntries;
        if (!lexEntry) return null;

        const meanings = lexEntry.map((le: Record<string, unknown>) => ({
            partOfSpeech: (le.lexicalCategory as Record<string, string>)?.text || 'unknown',
            definitions: ((le.entries as Record<string, unknown>[]))?.[0]
                ? ((((le.entries as Record<string, unknown>[])[0]).senses as Record<string, unknown>[]) || []).map(
                    (sense: Record<string, unknown>) => ({
                        definition: ((sense.definitions as string[]) || [''])[0],
                        example: ((sense.examples as Record<string, string>[]) || [])[0]?.text,
                    })
                )
                : [],
        }));

        const pronunciation = lexEntry[0]?.entries?.[0]?.pronunciations?.[0];

        return {
            word: cleanWord,
            phonetic: pronunciation?.phoneticSpelling || undefined,
            audioUrl: pronunciation?.audioFile || undefined,
            meanings,
        };
    } catch (error) {
        console.error('Oxford API error:', error);
        return null;
    }
}

/**
 * Look up a word using the Free Dictionary API (no auth needed).
 * https://dictionaryapi.dev/
 */
export async function lookupFree(
    word: string
): Promise<DictionaryResult | null> {
    try {
        const cleanWord = word.toLowerCase().trim().replace(/[^a-z'-]/g, '');
        if (!cleanWord) return null;

        const response = await fetch(
            `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cleanWord)}`
        );

        if (!response.ok) return null;

        const data = await response.json();
        const entry = data[0];
        if (!entry) return null;

        const phonetic =
            entry.phonetic ||
            entry.phonetics?.find((p: Record<string, string>) => p.text)?.text;
        const audioUrl = entry.phonetics?.find(
            (p: Record<string, string>) => p.audio && p.audio.length > 0
        )?.audio;

        const meanings = (entry.meanings || []).map(
            (m: Record<string, unknown>) => ({
                partOfSpeech: m.partOfSpeech || 'unknown',
                definitions: ((m.definitions as Record<string, unknown>[]) || [])
                    .slice(0, 3)
                    .map((d: Record<string, unknown>) => ({
                        definition: d.definition as string,
                        example: d.example as string | undefined,
                    })),
            })
        );

        return {
            word: cleanWord,
            phonetic,
            audioUrl,
            meanings,
        };
    } catch (error) {
        console.error('Free Dictionary API error:', error);
        return null;
    }
}

/**
 * Smart lookup — uses Oxford if keys are available, falls back to free API.
 */
export async function lookupWord(
    word: string,
    oxfordAppId?: string,
    oxfordAppKey?: string
): Promise<DictionaryResult | null> {
    // Try Oxford first if keys are provided
    if (oxfordAppId && oxfordAppKey) {
        const result = await lookupOxford(word, oxfordAppId, oxfordAppKey);
        if (result) return result;
    }

    // Fall back to free API
    return lookupFree(word);
}
