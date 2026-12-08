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

/** First two senses, in `lang` when available, the other language otherwise (lessons may carry only one). */
export function meaning(word: Word, lang: Lang): string {
  const [wanted, other] = lang === 'fr' ? [word.fr, word.en] : [word.en, word.fr];
  const senses = wanted?.length ? wanted : (other ?? []);
  return senses.slice(0, 2).join(' ; ');
}

export interface Messages {
  langName: string;
  loading: string;
  loadError: (e: string) => string;
  nextSession: string;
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
  lessons: string;
  importLesson: string;
  lessonImported: (count: number, skipped: number) => string;
  lessonInvalid: string;
  noLessons: string;
  wordCount: (count: number) => string;
  study: string;
  remove: string;
  importHelp: string;
  copyPrompt: string;
  promptCopied: string;
  openIn: (name: string) => string;
  pasteAnswer: string;
  preview: string;
  orFile: string;
  pinyinCheck: string;
  confirmImport: string;
  cancel: string;
  share: string;
  linkCopied: string;
  folder: string;
  noFolder: string;
  masteredLessons: (count: number) => string;
  moreActions: string;
}

export const messages: Record<Lang, Messages> = {
  fr: {
    langName: 'Français',
    loading: 'Chargement…',
    loadError: (e) => `Erreur de chargement : ${e}`,
    nextSession: 'Prochaine session',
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
    lessons: 'Leçons',
    importLesson: 'Importer une leçon',
    lessonImported: (n, s) => {
      const skipped = s > 1 ? `, ${String(s)} mots invalides ignorés` : ', 1 mot invalide ignoré';
      return `Leçon importée : ${String(n)} mot${n > 1 ? 's' : ''}${s > 0 ? skipped : ''}.`;
    },
    lessonInvalid: 'Leçon invalide : aucun JSON au bon format.',
    noLessons: 'Aucune leçon importée.',
    wordCount: (n) => `${String(n)} mot${n > 1 ? 's' : ''}`,
    study: 'Réviser',
    remove: 'Supprimer',
    importHelp:
      'Copie la consigne (ou ouvre un assistant IA), joins ton cours (PDF, slides, Word, photo), puis colle sa réponse ici.',
    copyPrompt: 'Copier la consigne',
    promptCopied: 'Consigne copiée.',
    openIn: (name) => `Ouvrir dans ${name}`,
    pasteAnswer: 'Réponse de l’assistant',
    preview: 'Aperçu',
    orFile: 'Ou un fichier .json',
    pinyinCheck: 'Pinyin différent du HSK, à vérifier :',
    confirmImport: 'Importer',
    cancel: 'Annuler',
    share: 'Partager',
    linkCopied: 'Lien copié.',
    folder: 'Dossier',
    noFolder: 'Sans dossier',
    masteredLessons: (n) => `Leçons maîtrisées (${String(n)})`,
    moreActions: 'Options',
  },
  en: {
    langName: 'English',
    loading: 'Loading…',
    loadError: (e) => `Loading error: ${e}`,
    nextSession: 'Next session',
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
    lessons: 'Lessons',
    importLesson: 'Import a lesson',
    lessonImported: (n, s) =>
      `Lesson imported: ${String(n)} word${n === 1 ? '' : 's'}` +
      (s > 0 ? `, ${String(s)} skipped (invalid).` : '.'),
    lessonInvalid: 'Invalid lesson: no JSON in the expected format.',
    noLessons: 'No lessons imported yet.',
    wordCount: (n) => `${String(n)} word${n === 1 ? '' : 's'}`,
    study: 'Review',
    remove: 'Delete',
    importHelp:
      'Copy the prompt (or open an AI assistant), attach your course (PDF, slides, Word, photo), then paste its answer here.',
    copyPrompt: 'Copy the prompt',
    promptCopied: 'Prompt copied.',
    openIn: (name) => `Open in ${name}`,
    pasteAnswer: 'Assistant’s answer',
    preview: 'Preview',
    orFile: 'Or a .json file',
    pinyinCheck: 'Pinyin differs from HSK, please check:',
    confirmImport: 'Import',
    cancel: 'Cancel',
    share: 'Share',
    linkCopied: 'Link copied.',
    folder: 'Folder',
    noFolder: 'No folder',
    masteredLessons: (n) => `Mastered lessons (${String(n)})`,
    moreActions: 'Options',
  },
};
