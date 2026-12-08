import type { Lang } from './i18n.ts';

/** Instructions pasted into any LLM together with a course (PDF, slides, Word, photo). Format: docs/lesson-format.md. */
const FORMAT =
  '{ "version": 1, "title": "…", "words": [{ "h": "爸爸", "p": "bàba", "fr": ["papa"], "en": ["dad"] }] }';

export const prompts: Record<Lang, string> = {
  fr: `Extrais le vocabulaire chinois du cours joint et produis uniquement un JSON conforme au format ci-dessous, sans texte autour.
- version : 1. title : titre court de la leçon (ex. « Leçon 3 — La famille »).
- words : un objet par mot, dans l'ordre du cours. Si le cours a une liste de vocabulaire (生词, vocabulaire), uniquement les mots de cette liste. Sinon, le vocabulaire à réviser : les mots du thème du cours et ceux qui sont nouveaux pour son niveau, pris dans tout le cours (textes, dialogues, exemples, exercices). Exclus les mots courants qu'un élève de ce niveau connaît déjà (pronoms, particules, nombres, verbes de base comme 是, 有, 去, 吃) et les noms propres (personnes, lieux, écoles). Pas de limite de nombre : donne tous les mots qui répondent à ces critères.
- h : le mot en caractères simplifiés, 1 à 4 caractères. Pas de phrases, pas d'expressions plus longues, pas de ponctuation. Si le cours est en traditionnel, convertis en simplifié.
- p : le pinyin standard avec accents de ton (ā á ǎ à, ü), syllabes d'un même mot attachées (zhàopiàn), apostrophe avant une syllabe commençant par a/e/o (nǚ'ér). Ton neutre sans accent (bàba). Jamais de chiffres. Garde la lecture utilisée dans le cours pour les caractères à plusieurs lectures.
- fr et en : 1 à 3 sens courts chacun, le sens vu en cours en premier. Pour un classificateur, écris « (classificateur de …) » / « (measure word for …) ».
- N'invente pas de mots absents du cours ; un mot répété une seule fois.
- Si aucun cours n'est joint, réponds seulement : « Envoie-moi ton cours (PDF, slides, Word ou photo). »
Format :
${FORMAT}`,
  en: `Extract the Chinese vocabulary from the attached course and output only JSON matching the format below, with no text around it.
- version: 1. title: short lesson title (e.g. "Lesson 3 — Family").
- words: one object per word, in course order. If the course has a vocabulary list (生词, vocabulary), only the words of that list. Otherwise, the vocabulary to review: words of the course's theme and words that are new for its level, taken from the whole course (texts, dialogues, examples, exercises). Leave out common words a student at that level already knows (pronouns, particles, numbers, basic verbs such as 是, 有, 去, 吃) and proper nouns (people, places, schools). No limit on the number: give every word that meets these criteria.
- h: the word in simplified characters, 1 to 4 characters. No sentences, no longer phrases, no punctuation. If the course uses traditional characters, convert to simplified.
- p: standard pinyin with tone marks (ā á ǎ à, ü), syllables of one word joined (zhàopiàn), apostrophe before a syllable starting with a/e/o (nǚ'ér). Neutral tone unmarked (bàba). Never tone numbers. Keep the reading used in the course for characters with several readings.
- fr and en: 1 to 3 short senses each, the sense taught in the course first. For a classifier, write "(classificateur de …)" / "(measure word for …)".
- Do not invent words absent from the course; list each word once.
- If no course is attached, only answer: "Send me your course (PDF, slides, Word or photo)."
Format:
${FORMAT}`,
};

/** Chat pages that accept a prefilled message; the user only attaches the course. */
export function llmLinks(prompt: string): { name: string; url: string }[] {
  const q = encodeURIComponent(prompt);
  return [
    { name: 'ChatGPT', url: `https://chatgpt.com/?q=${q}` },
    { name: 'Claude', url: `https://claude.ai/new?q=${q}` },
  ];
}
