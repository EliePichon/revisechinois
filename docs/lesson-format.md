# Format des leçons importées

Une leçon est un fichier JSON : la liste des mots d'un cours, à réviser dans ReviseChinois
(menu **Leçons** → importer). Schéma formel : [`lesson.schema.json`](lesson.schema.json).
Exemple complet : [`lesson-example.json`](lesson-example.json).

```json
{
  "version": 1,
  "title": "Leçon 3 — La famille",
  "words": [
    { "h": "爸爸", "p": "bàba", "fr": ["papa"], "en": ["dad"] },
    { "h": "全家福", "p": "quánjiāfú", "fr": ["photo de famille"], "en": ["family photo"] }
  ]
}
```

## Champs

| Champ     | Obligatoire  | Règle                                                                    |
| --------- | ------------ | ------------------------------------------------------------------------ |
| `version` | oui          | toujours `1`                                                             |
| `title`   | oui          | nom affiché ; réimporter un fichier de même titre remplace la leçon      |
| `words`   | oui          | au moins un mot                                                          |
| `h`       | oui          | caractères chinois **simplifiés**, 1 à 4 caractères, sans ponctuation    |
| `p`       | oui          | pinyin **avec accents de ton** (`nǚ'ér`, `zhàopiàn`), jamais de chiffres |
| `fr`      | `fr` ou `en` | sens en français, du plus courant au moins courant, courts (1–4 mots)    |
| `en`      | `fr` ou `en` | sens en anglais, même règle                                              |

## Comportement à l'import

- Un mot invalide est ignoré (le nombre de mots ignorés est affiché) ; une leçon sans aucun mot valide est refusée.
- Doublons (même `h` + `p`) : seul le premier est gardé.
- Un mot déjà présent dans les listes HSK partage sa progression avec le mode HSK
  (comparaison du pinyin sans espaces ni apostrophes : `hái yǒu` = `háiyǒu`).
- L'app affiche deux sens au plus ; si la langue choisie manque, l'autre est affichée.

## Créer une leçon depuis un cours

Dans l'app, menu **Leçons** :

1. **Copier la consigne** (ou **Ouvrir dans ChatGPT / Claude**, consigne préremplie), joindre le cours
   (PDF, slides, Word, photo) dans l'assistant.
2. Coller sa réponse dans **Réponse de l'assistant** → **Aperçu** : le texte autour du JSON et les blocs
   ```json sont ignorés ; les mots dont le pinyin diffère du HSK sont signalés.

   ```
3. **Importer**. Un fichier `.json` reste accepté.

Texte de la consigne (FR/EN) : [`src/lib/prompt.ts`](../src/lib/prompt.ts).

## Partager une leçon

**Partager** produit un lien `…/revisechinois/#lesson=<code>` : la leçon y est compressée (deflate + base64url),
rien n'est hébergé. Ouvrir le lien affiche l'aperçu, puis l'import. Environ 50 caractères par mot.
