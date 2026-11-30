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

## Consigne pour le LLM

À coller avec la leçon (PDF, Word, photo…) :

> Extrais le vocabulaire chinois de cette leçon et produis **uniquement** un JSON conforme au format ci-dessous,
> sans texte autour.
>
> - `version` : 1. `title` : titre court de la leçon (ex. « Leçon 3 — La famille »).
> - `words` : un objet par mot de vocabulaire étudié dans la leçon, dans l'ordre de la leçon.
> - `h` : le mot en caractères simplifiés, 1 à 4 caractères. Pas de phrases, pas d'expressions plus longues,
>   pas de ponctuation. Si la leçon est en traditionnel, convertis en simplifié.
> - `p` : le pinyin standard avec accents de ton (ā á ǎ à, ü), syllabes d'un même mot attachées (`zhàopiàn`),
>   apostrophe avant une syllabe commençant par a/e/o (`nǚ'ér`). Ton neutre sans accent (`bàba`). Jamais de chiffres.
>   Garde la lecture utilisée dans la leçon pour les caractères à plusieurs lectures.
> - `fr` et `en` : 1 à 3 sens courts chacun, le sens vu en cours en premier. Pour un classificateur,
>   écris « (classificateur de …) » / « (measure word for …) ».
> - Ne pas inventer de mots absents de la leçon ; un mot répété une seule fois.
>
> Format :
>
> ```json
> { "version": 1, "title": "…", "words": [{ "h": "爸爸", "p": "bàba", "fr": ["papa"], "en": ["dad"] }] }
> ```
