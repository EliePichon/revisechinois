# ENGINE — règles de code

Règles non négociables. Chaque règle indique l'outil qui l'applique. `npm run check` = tout.
Assouplir un seuil ou une config qualité = décision utilisateur, notée dans PLAN.md › Décisions.

## Types

- TypeScript `strict` + `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`. — tsconfig, svelte-check
- Pas de `any`, pas de `!` non-null, `@ts-expect-error` seulement avec description, jamais `@ts-ignore`. — typescript-eslint strictTypeChecked
- Données externes (JSON HSK, leçons importées, import de progression) validées à la frontière, typées ensuite. — revue + tests

## Architecture

- Couches : `src/lib/` (logique pure, sans Svelte ni DOM) ← `src/components/` (UI). Jamais l'inverse. — dependency-cruiser
- Aucun import circulaire. — dependency-cruiser `no-circular`
- Aucun module orphelin, export inutilisé, dépendance inutilisée. — knip, dependency-cruiser `no-orphans`
- Pas de fichier fourre-tout : noms `utils`, `helpers`, `common`, `misc`, `shared` interdits ; pas de barrel `index.ts`. Un module = un concept nommé par son domaine (`srs.ts`, `pinyin.ts`). — eslint-plugin-check-file
- Accès localStorage uniquement dans `src/lib/store.ts`. — eslint `no-restricted-globals` ailleurs

## Taille et complexité

- Fichier ≤ 200 lignes, fonction ≤ 40 lignes, ≤ 3 paramètres, profondeur ≤ 3. — eslint max-lines, max-lines-per-function, max-params, max-depth
- Complexité cognitive ≤ 10. — eslint-plugin-sonarjs
- Composant Svelte : un rôle ; logique non triviale extraite dans `src/lib/`. — max-lines + revue

## Duplication

- Copier-coller ≤ 1 % (blocs ≥ 50 tokens). — jscpd
- Pas de fonctions identiques, pas de chaînes répétées. — sonarjs no-identical-functions, no-duplicate-string
- Avant d'écrire une fonction, chercher l'existant dans `src/lib/`.

## Style

- Formatage : Prettier (+ plugin svelte), jamais discuté. — prettier --check
- Imports triés, type-only imports explicites. — eslint
- `eslint-disable` : ciblé, une règle, avec justification ; directives inutiles = erreur. — eslint-comments, --report-unused-disable-directives
- Zéro warning toléré. — --max-warnings 0, svelte-check --fail-on-warnings

## Tests

- Toute logique de `src/lib/` testée (vitest). Couverture `src/lib/` ≥ 90 % lignes et branches. — vitest coverage thresholds
- Bug corrigé = test qui le reproduit d'abord.

## Application

| Moment             | Outil               | Contrôle                                                                     |
| ------------------ | ------------------- | ---------------------------------------------------------------------------- |
| Édition par Claude | hook PostToolUse    | prettier + eslint --fix sur le fichier, erreurs restantes renvoyées à Claude |
| Édition par Claude | hook PreToolUse     | refuse toute modif des configs qualité                                       |
| Fin de tour Claude | hook Stop           | `npm run check:fast` (types, lint, cycles)                                   |
| Commit             | lefthook pre-commit | prettier, eslint sur fichiers stagés, svelte-check                           |
| Push               | lefthook pre-push   | `npm run check`                                                              |
| CI                 | GitHub Actions      | `npm run check` + build, bloque le déploiement                               |
