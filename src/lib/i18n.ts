import type { Word } from './srs.ts';

export type Lang = 'fr' | 'en';
export const LANGS: readonly Lang[] = ['fr', 'en'];

export function detectLang(locale: string): Lang {
  return locale.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

export function isLang(value: unknown): value is Lang {
  return value === 'fr' || value === 'en';
}

export const levelName = (l: number): string => (l === 7 ? 'HSK 7–9' : `HSK ${String(l)}`);

/** First two senses, in `lang` when available, English otherwise. */
export function meaning(word: Word, lang: Lang): string {
  const senses = lang === 'fr' && word.fr?.length ? word.fr : word.en;
  return senses.slice(0, 2).join(' ; ');
}

export interface Messages {
  langName: string;
  loading: string;
  loadError: (e: string) => string;
  currentStep: string;
  start: string;
  progress: string;
  settings: string;
  typeWord: string;
  submit: string;
  next: string;
  hint: string;
  summary: (correct: number, total: number) => string;
  back: string;
  language: string;
  startLevel: string;
  startLevelHelp: string;
  backup: string;
  exportProgress: string;
  importProgress: string;
  imported: (count: number) => string;
  importFailed: string;
}

export const messages: Record<Lang, Messages> = {
  fr: {
    langName: 'Français',
    loading: 'Chargement…',
    loadError: (e) => `Erreur de chargement : ${e}`,
    currentStep: 'Étape en cours',
    start: 'Commencer',
    progress: 'Progression',
    settings: 'Réglages',
    typeWord: 'Recopier le mot',
    submit: 'Valider',
    next: 'Continuer',
    hint: 'Indice',
    summary: (c, t) => `Session terminée : ${String(c)} / ${String(t)} bonnes réponses.`,
    back: 'Retour',
    language: 'Langue',
    startLevel: 'Niveau de départ',
    startLevelHelp: 'Les niveaux inférieurs sont considérés maîtrisés. Réversible.',
    backup: 'Sauvegarde',
    exportProgress: 'Exporter la progression',
    importProgress: 'Importer une sauvegarde',
    imported: (n) => `Sauvegarde importée : ${String(n)} mot${n > 1 ? 's' : ''}.`,
    importFailed: 'Fichier de sauvegarde invalide.',
  },
  en: {
    langName: 'English',
    loading: 'Loading…',
    loadError: (e) => `Loading error: ${e}`,
    currentStep: 'Current step',
    start: 'Start',
    progress: 'Progress',
    settings: 'Settings',
    typeWord: 'Type the word',
    submit: 'Check',
    next: 'Continue',
    hint: 'Hint',
    summary: (c, t) => `Session complete: ${String(c)} / ${String(t)} correct.`,
    back: 'Back',
    language: 'Language',
    startLevel: 'Starting level',
    startLevelHelp: 'Lower levels are marked as mastered. Reversible.',
    backup: 'Backup',
    exportProgress: 'Export progress',
    importProgress: 'Import a backup',
    imported: (n) => `Backup imported: ${String(n)} word${n === 1 ? '' : 's'}.`,
    importFailed: 'Invalid backup file.',
  },
};
