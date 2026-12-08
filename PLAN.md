# ReviseChinois — plan maître

> Besoin initial : INSTRUCTIONS.md. Ce fichier est la source de vérité entre sessions.
> **Mode d'emploi** : une session = une étape. Lire « Décisions » + « Journal », réaliser la première étape non cochée,
> cocher, ajouter une entrée au Journal, puis committer (un commit par étape). Toute décision nouvelle va dans « Décisions ».

## Décisions

- Stack : Vite + Svelte 5 + vite-plugin-pwa, TypeScript strict, tests vitest.
- Qualité : règles dans ENGINE.md, appliquées par outillage (hooks Claude Code, lefthook, CI). Seuils stricts.
- TypeScript épinglé `~6.0` (TS 7 incompatible avec typescript-eslint et svelte-check au 2026-11-30).
- `*.test.ts` : `max-lines-per-function` et `sonarjs/no-duplicate-string` désactivés (blocs describe, fixtures) ; tout le reste strict.
- guard-config protège la liste du plan ; package.json reste éditable (scripts surveillés en revue).
- HSK 3.0 : niveaux 1–6 + bande 7–9 = niveau « 7 ». Mots de 1 à 3 caractères.
- Données HSK : mots/pinyin/niveau = liste officielle (ivankra/hsk30, MIT) ; sens EN + rang de fréquence = drkameleon/complete-hsk-vocabulary (MIT). Sources épinglées par SHA. Polyphones = entrées distinctes, au niveau officiel.
- Exercices : QCM 4 choix (hanzi→pinyin, pinyin→hanzi) + grille de 5 paires ; puis saisie : hanzi affiché, retapé via IME chinois, collage bloqué.
- Traduction affichée après chaque réponse ; bouton indice. Langue FR/EN, défaut = locale navigateur.
- SRS Leitner maison, progression partagée HSK / leçons (clé `hanzi|pinyin`).
- Nouveaux mots au fil de l'eau (remplace les étapes de 10 mots bloquantes, étape 8) : sessions de 15 mots, 3 places réservées aux nouveaux tant que moins de 30 mots sont en boîtes 1–5.
- Une seule bonne réponse par exercice : jamais deux mots dont le hanzi de l'un peut se lire comme le pinyin de l'autre (homophones, polyphones), en QCM comme en grille. Un ton différent = pinyin différent, donc proposé.
- Niveau de départ choisi → niveaux inférieurs marqués maîtrisés (réversible).
- Données 100 % locales (localStorage) + export/import JSON.
- FR traduit une fois par Claude Code en session (pas d'API ni de SDK), fusionné et validé par `scripts/translate-fr.ts` (`npm run merge:fr -- f.json`, entrée `{"h|p": [sens]}`), JSON commité. Gloses courtes de dictionnaire, sens principaux d'abord (1 à 4). `build-hsk.ts` conserve les `fr` existants.
- Leçons importées : JSON + JSON Schema + doc pour le LLM.
- Déploiement : git + GitHub Pages (Actions).
- Import de cours (étape 9) : pas de clé API ni de backend (peu d'utilisateurs ont une clé, clé exposée dans un site public). Consigne copiée vers le LLM de l'utilisateur, réponse collée ; `extractJson` lit du premier `{` au dernier `}`. Consigne source unique : `src/lib/prompt.ts`.
- Partage de leçon : JSON → deflate-raw (`CompressionStream` natif) → base64url dans `#lesson=` ; pas d'hébergement. Import depuis une URL distante (gist) seulement si des leçons dépassent la taille d'un lien partageable.
- Leçon v1 : `{version:1, title, words:[{h,p,fr?,en?}]}`, h = 1–4 caractères Han, pinyin à diacritiques (chiffres refusés), au moins une langue. Mots invalides ignorés et comptés, doublons fusionnés. Réimport d'un même titre = remplacement.
- Mot de leçon présent en HSK (h + pinyin sans espaces/apostrophes) : pinyin et niveau HSK repris → progression partagée ; hors HSK : niveau 0.
- Session leçon : sélection SRS habituelle restreinte à la leçon, complétée jusqu'à 15 avec les autres mots de la leçon (échéance la plus proche d'abord) : jamais vide.
- Leçons incluses dans la sauvegarde (champ `lessons`, absent = anciennes sauvegardes, leçons actuelles conservées).
- PWA : vite-plugin-pwa `generateSW`, `registerType: autoUpdate`, précache de tout (données HSK incluses, ~1,4 Mo) → 100 % hors ligne dès la 1re visite. Icône 汉 blanc sur #3b6fd8 (SVG + PNG 192/512 any+maskable, apple-touch 180), PNG rasterisés une fois et commités.
- Dépôt public EliePichon/revisechinois ; Pages en mode Actions ; CI Node 22 : `npm ci`, `npm run check`, build, déploiement.
- Rangement des leçons (étape 10) : champ `folder` optionnel, propre à l'app (hors format LLM, mais conservé en stockage, sauvegarde et lien de partage) ; liste groupée par dossier (`<details>` repliables, « sans dossier » en premier, liste plate s'il n'y a aucun dossier) ; réimport d'un même titre = même dossier.
- Progression par leçon : appris (boîte ≥ 4) / total, comme l'accueil. Leçon maîtrisée = tous ses mots en boîte ≥ 6 → rangée dans « Leçons maîtrisées » (fermé par défaut), sans retour automatique quand des révisions sont dues (choix utilisateur) : les mots hors HSK d'une leçon maîtrisée ne sont révisés que si on la rouvre.
- Consigne d'import : la liste de vocabulaire du cours (生词) si elle existe ; sinon le vocabulaire à réviser (thème du cours + mots nouveaux pour son niveau), sans les mots courants déjà connus à ce niveau ni les noms propres ; pas de limite de nombre.
- Appariement HSK tolérant au sandhi : les cours écrivent 一/不 avec changement de ton (yìqǐ, búyào), le HSK le ton de dictionnaire (yīqǐ, bùyào) → second essai avec la forme de dictionnaire (`citationKey`, lesson.ts).
- Cours réels de test dans `fixtures/courses/`, ignoré par git (dépôt public : droits d'auteur, données perso) ; réponses JSON des LLM commitées dans `fixtures/lessons/` et lues par les tests.

## Architecture cible

```
index.html, vite.config.ts (base '/revisechinois/'), vitest.config.ts (couverture)
scripts/build-hsk.ts, scripts/translate-fr.ts (fusion FR)
public/data/hsk{1..7}.json   — [{h,p,l,en[],fr[]}] trié par fréquence
src/lib/{srs,session,store,lesson,i18n}.ts   — logique pure testée (srs, session, lesson)
src/components/{Home,Session,Mcq,PairGrid,TypeIn,Settings,Lessons,LessonList,LessonImport}.svelte
docs/lesson-format.md, docs/lesson.schema.json
.github/workflows/deploy.yml
tsconfig.json, eslint.config.js, .prettierrc, .dependency-cruiser.cjs, knip.json, .jscpd.json, lefthook.yml
.claude/settings.json, .claude/hooks/{post-edit,guard-config,stop-check}.sh
```

## Règles SRS (référence)

- État par mot `{box, due, auto}`.
- Boîtes 1–3 : QCM/paires. 4–5 : saisie. 6–11 : révision à 1, 3, 7, 21, 60, 180 j (saisie ou QCM).
- Succès → +1. Erreur → −1 (min 1). Indice utilisé → pas d'avance.
- Niveau de départ N : niveaux < N → box 11, auto:true, due étalé 30–180 j ; redescendre N supprime les auto:true intacts.
- Session de 15 mots : dus → en cours (box 1–5, les moins récemment vus d'abord) → nouveaux (niveau puis fréquence). 3 places gardées aux nouveaux si < 30 mots en cours ; places vides complétées par des nouveaux.
- Distracteurs : même niveau, même longueur, pinyin proche de préférence ; aucun conflit de lecture entre choix.

## Étapes

### 1. Socle

- [x] git init, .gitignore, scaffold Vite + Svelte 5, page vide qui tourne
- [x] scripts/build-hsk.ts depuis drkameleon/complete-hsk-vocabulary → public/data/hsk*.json (EN)
- [x] Vérif : nombre de mots par niveau cohérent, échantillon relu

### 1b. Outillage qualité (voir ENGINE.md)

- [x] devDeps : typescript, svelte-check, eslint, typescript-eslint, eslint-plugin-svelte, eslint-plugin-sonarjs, eslint-plugin-check-file, @eslint-community/eslint-plugin-eslint-comments, eslint-plugin-simple-import-sort, prettier, prettier-plugin-svelte, dependency-cruiser, knip, jscpd, vitest, @vitest/coverage-v8, lefthook
- [x] tsconfig strict ; eslint.config.js (seuils ENGINE) ; .dependency-cruiser.cjs (no-circular, no-orphans, lib ↛ components/svelte) ; knip.json ; .jscpd.json (threshold 1, minTokens 50) ; vitest.config.ts couverture src/lib ≥ 90
- [x] Scripts npm : lint, format, types, deps, dead, dupes, test, check:fast (types+lint+deps), check (tout, enchaîné par &&)
- [x] lefthook.yml : pre-commit (prettier, eslint stagés, svelte-check), pre-push (check) ; `lefthook install`
- [x] .claude/settings.json + .claude/hooks/ (guard-config.sh créé et activé en dernier, sinon il bloque sa propre mise en place) :
      post-edit.sh (PostToolUse Edit|Write|MultiEdit : jq lit file_path, prettier --write + eslint --fix si .ts/.svelte/.js, exit 2 + stderr si erreurs),
      stop-check.sh (Stop : sort si stop_hook_active, sinon check:fast, exit 2 si échec),
      guard-config.sh (PreToolUse : exit 2 si cible ∈ eslint.config.js, tsconfig*.json, .dependency-cruiser.cjs, knip.json, .jscpd.json, vitest.config.ts, lefthook.yml, .claude/**)
- [x] Vérif : fichiers pièges (cycle a↔b, utils.ts, fonction 60 lignes, bloc dupliqué, any) → chaque outil échoue ; on les supprime ; check vert

### 2. Moteur

- [x] src/lib/srs.ts + tests
- [x] src/lib/session.ts (file, priorités, distracteurs) + tests
- [x] src/lib/store.ts (localStorage) + tests

### 3. Exercices

- [x] Mcq.svelte, PairGrid.svelte, TypeIn.svelte (collage bloqué, lang="zh")
- [x] Session.svelte : enchaînement, feedback + traduction, indice
- [x] Home.svelte : progression HSK, lancer une session
- [ ] Vérif navigateur mobile : une étape HSK1 complète jusqu'à la saisie

### 4. Réglages

- [x] i18n.ts, choix FR/EN
- [x] Niveau de départ (réversible)
- [x] Export / import de la progression

### 5. Leçons importées

- [x] docs/lesson.schema.json + docs/lesson-format.md (consigne prête pour le LLM)
- [x] src/lib/lesson.ts (validation) + tests
- [x] Lessons.svelte : import, liste, suppression, session restreinte
- [x] Leçon exemple dans docs/

### 6. Traductions FR

- [x] scripts/translate-fr.ts (fusion validée, idempotente ; traduction faite en session)
- [x] FR pour HSK 1–3, relecture échantillon
- [x] FR pour HSK 4–7

### 7. PWA & déploiement

- [x] Manifest, icônes, service worker, fonctionnement hors ligne
- [x] Workflow GitHub Pages (job `npm run check` avant build), site en ligne en HTTPS
- [ ] Vérif : installation sur téléphone

### 8. Retours d'usage

- [x] Nouveaux mots à chaque session, sessions de longueur constante
- [x] Plus de double bonne réponse (QCM et grille de paires)

### 9. Import de cours

- [x] Consigne LLM dans l'app (FR/EN) : copier, liens ChatGPT / Claude préremplis
- [x] Collage de la réponse (texte autour et ```json tolérés), fichier conservé
- [x] Aperçu avant import, avertissement pinyin ≠ HSK
- [x] Partage de leçon par lien `#lesson=` (données compressées dans l'URL)
- [ ] Vérif : vraie réponse LLM sur un PDF de cours, sur téléphone

### 10. Gestion des leçons

- [x] Dossiers : champ par leçon, liste groupée et repliable
- [x] Progression par leçon (barre appris / total)
- [x] Leçons maîtrisées masquées par défaut, retrouvables
- [x] Consigne LLM : liste de vocabulaire du cours, sinon tous les mots (retour « toujours 12 mots »)
- [x] Vérif : slides HSK4 réimportées → 12 mots, fixture commitée
- [ ] Vérif : PDF S08 réextrait avec la consigne finale (vocabulaire du thème, sans 我/的/是)

## Journal

<!-- Une entrée par session : date, étape, fait, écarts au plan, décisions, retours utilisateur, points ouverts. -->

- 2026-11-30 — Cadrage : questions/réponses sur stack, HSK, exercices, SRS, leçons, déploiement. Décisions ci-dessus. Prochaine étape : 1.
- 2026-11-30 — Qualité : ENGINE.md rédigé. Passage JS → TypeScript strict. ESLint 9 + Prettier, dependency-cruiser, knip, jscpd ; contrôles via hooks Claude Code + lefthook + CI ; seuils stricts. Outillage à installer à l'étape 1b. Écartés pour l'instant : size-limit, commitlint, Stryker.
- 2026-11-30 — Étape 1 (Socle). Fait : git init, scaffold Vite + Svelte 5 + TS écrit à la main (pas create-vite, évite les fichiers démo), `base: '/revisechinois/'`, App.svelte provisoire affiche le nb de mots HSK1 ; `scripts/build-hsk.ts` (`npm run build:hsk`, Node `--experimental-strip-types`, pas de tsx). Comptes : 496 / 746 / 949 / 985 / 1061 / 1119 / 5187 = 10 543 mots (11 092 lignes officielles − 476 mots ≥ 4 car. − doublons h|p). 0 mot sans EN. Build + preview OK (HTTP), rendu navigateur non vérifié.
  Écarts : source pinyin/niveau changée — drkameleon liste toutes les lectures CEDICT (的 dī « taxi », 吗 má, 听 yǐn…) → bruit inacceptable en QCM ; la liste officielle donne la bonne lecture par niveau (还 hái/huán HSK1, 得 děi HSK4). Appariement EN : pinyin exact → sans tons (tons neutres divergents) → toutes les formes (血 xiě absent de CEDICT) ; erhua 笑话儿 → 笑话 ; notes « surname X », « also pr. », « variant of » retirées si d'autres sens existent. Variantes officielles « 爸爸|爸 » : seule la 1re gardée ; indices d'homographes (称1) et « … » retirés. `fr` absent des JSON jusqu'à l'étape 6. `@types/node` ajouté (script). tsconfig minimal, durci en 1b.
  Points ouverts : quelques sens EN peuvent venir d'une autre lecture via le dernier repli (rare) ; App.svelte à remplacer par Home.svelte (étape 3).
- 2026-11-30 — Étape 1b (Outillage). Fait : devDeps (ESLint 10, typescript-eslint 8 strictTypeChecked + stylistic, svelte, sonarjs, check-file, eslint-comments, simple-import-sort, Prettier 3, dependency-cruiser 18, knip 6, jscpd 5, vitest 5 + coverage-v8, lefthook 2, svelte-check 4) ; configs selon ENGINE ; scripts npm `check:fast` / `check` ; lefthook installé (pre-commit prettier/eslint stagés + svelte-check, pre-push check) ; `.claude/settings.json` + hooks post-edit, stop-check, guard-config (en dernier). `npm run check` vert.
  Pièges vérifiés, tous en échec sur la bonne règle : cycle a↔b (deps no-circular), utils.ts (check-file), fonction 62 lignes (max-lines-per-function), bloc dupliqué (jscpd), `any` (lint), fichier orphelin (knip + no-orphans), localStorage hors store (no-restricted-globals), lib → svelte (lib-no-ui), couverture < 90 % (vitest). Hooks testés via stdin : post-edit exit 2 sur fichier fautif, stop exit 2 si check:fast échoue, guard exit 2 sur configs/.claude, 0 ailleurs.
  Écarts : TS 7 → 6.0.3 (incompatibilité) ; `@eslint/js` ajouté (import direct) ; knip sans `entry` (auto-détecté) ; vitest `passWithNoTests` tant que src/lib est vide ; build-hsk.ts adapté aux règles (String() dans templates, Array.from au lieu de spread). Tentative d'assouplir `restrict-template-expressions` (allowNumber) refusée → code corrigé à la place.
  Points ouverts : hooks Claude actifs à la prochaine session (ou via /hooks) ; guard ne couvre pas les éditions via Bash (filet : lefthook + CI) ; pre-commit lefthook pas encore exercé (aucun commit).
- 2026-11-30 — Étape 2 (Moteur). Fait : `src/lib/srs.ts` (Word, Card `{box, due, auto}`, `answer`, `exerciseFor`, `isDue`, `applyStartLevel`), `src/lib/session.ts` (`currentStep`, `pickWords`, `distractors`, `buildPuzzles` → mcq h2p/p2h, pairs, type), `src/lib/store.ts` (`parseProgress` frontière, `loadProgress`/`saveProgress`). 24 tests, couverture 100 % lignes / 97,5 % branches. `npm run check` vert.
  Décisions : `due` en ms epoch ; boîtes 1–5 dues immédiatement ; étape courante calculée (blocs fixes de 10 par niveau, ordre fréquence), aucun état stocké ; grille de paires si ≥ 5 mots en boîte 1–3, probabilité 1/4 par grille ; révision (boîte ≥ 6) : saisie ou QCM à 50 % ; indice + bonne réponse = boîte inchangée, indice + erreur = −1 ; distracteurs : même niveau + longueur → même niveau → tout, score pinyin sans tons identique (2) > même initiale (1), hanzi et pinyin distincts entre choix ; niveau de départ réversible conserve les cartes revues, cartes auto de mots hors liste conservées ; rng/now injectés.
  Écarts : libellés `.js`/`.mjs` du plan corrigés en `.ts` ; store testé (seuil de couverture) avec localStorage simulé via `vi.stubGlobal`.
  Points ouverts : validation des JSON HSK au chargement → étape 3 ; `passWithNoTests` retiré de vitest.config.ts (accord utilisateur ; durcissement) ; heuristique de proximité pinyin simple (`ponytail:` dans session.ts).
- 2026-11-30 — Étape 3 (Exercices). Fait : `src/lib/hsk.ts` (`parseWords`, frontière des JSON HSK), `record` (srs.ts), `levelStats` (session.ts) + tests ; composants `Mcq`, `PairGrid`, `TypeIn` (lang="zh", paste/drop bloqués), `Session` (indice = traduction + `hinted`, feedback ✓/✗ hanzi/pinyin/EN, résumé), `Home` (étape en cours, barres par niveau), `App.svelte` réécrit (charge hsk1–7 en parallèle, bascule Home/Session, sauvegarde à chaque réponse) ; `src/app.css` minimal mobile ; `index.html` lang="fr". 29 tests, couverture 100 % lignes. `npm run check` vert.
  Vérif navigateur (Chrome desktop, fenêtre étroite non appliquée) : QCM, grille de paires, saisie, indice, feedback, boîtes après réponse (erreur −1, indice tenu, succès +1), progression conservée au rechargement. Collage/dépôt : `defaultPrevented` vérifié par événements synthétiques.
  Bug corrigé (moteur étape 2) : une fois une étape entière en boîte ≥ 4, `currentStep` passait à la suivante et `pickWords` ne reprenait plus les mots en boîtes 4–5 → saisie jamais proposée. `pickWords` prend désormais tous les mots en boîtes 1–5 (test de régression d'abord).
  Décisions : puzzle `pairs` porte `right` (colonne pinyin mélangée par le rng injecté) ; rng = `crypto.getRandomValues` (sonarjs/pseudo-random) ; `record(progress, {word, correct, hinted}, now)` (max-params 3) ; pas d'indice dans la grille (traductions au feedback) ; 7 fichiers chargés au démarrage ; libellés FR en dur jusqu'à l'étape 4.
  Points ouverts : vérif sur vrai téléphone (IME chinois, viewport) non faite → case laissée ouverte (`npm run dev -- --host`) ; pas de bouton « quitter » en cours de session ; sens EN parfois longs (2 premiers affichés).
- 2026-11-30 — Étape 4 (Réglages). Fait : `src/lib/i18n.ts` (`Lang`, `detectLang`, catalogue `messages` FR/EN typé, `meaning` FR → repli EN, `levelName`) ; `Word.fr?` + `parseWords` accepte `fr` optionnel (étape 6 = données seules) ; `store.ts` : `Settings {lang, startLevel}` (`parseSettings` frontière, `loadSettings`/`saveSettings`), sauvegarde `serializeBackup`/`parseBackup` (`{version:1, progress, settings}`) ; `Settings.svelte` (langue, niveau de départ, export fichier, import) ; App : vues home/session/settings, `<html lang>` suit la langue ; tous les libellés via `t`. `MAX_LEVEL` exporté de srs.ts (hsk, store, App). 44 tests, couverture 100 % lignes. `npm run check` vert.
  Vérif navigateur (Chrome desktop) : bascule FR/EN de tous les libellés + `<html lang>` ; niveau HSK 3 → HSK1–2 pleins (1 242 cartes auto), étape en cours HSK3 ; retour HSK 1 → 0 carte ; import fichier invalide → erreur, fichier valide → progression + réglages restaurés, carte malformée écartée. Export : contenu couvert par tests, téléchargement non déclenché en navigateur.
  Décisions : import = remplacement (restauration), pas de fusion ni de confirmation ; changement de niveau appliqué par App (`applyStartLevel`), Settings n'émet que des réglages ; libellés passés en prop `t` (pas de contexte) ; sauvegarde versionnée, version inconnue refusée.
  Points ouverts : vérif téléphone de l'étape 3 toujours ouverte ; téléchargement d'export à tester sur mobile (étape 7).
- 2026-11-30 — Étape 5 (Leçons importées). Fait : `docs/lesson.schema.json` (JSON Schema 2020-12), `docs/lesson-format.md` (format, comportement, consigne prête à coller pour le LLM), `docs/lesson-example.json` (16 mots, famille, dont 姥姥 HSK 7–9 et 全家福 hors HSK) ; `src/lib/lesson.ts` (`parseLesson` frontière, `parseLessons` stockage, `lessonWords` appariement HSK) ; `pickLessonWords` (session.ts) ; store : `loadLessons`/`saveLessons`, sauvegarde `{version:1, progress, settings, lessons}` (type `Backup`) ; `meaning` replie sur l'autre langue ; `Lessons.svelte` (import fichier, liste, Réviser, Supprimer) ; bouton « Leçons » sur l'accueil. 53 tests, couverture 100 % lignes ; le test lit `docs/lesson-example.json` (exemple tenu valide). `npm run check` vert.
  Vérif navigateur (Chrome desktop, fichiers injectés par script) : JSON cassé → erreur ; leçon avec 2 mots invalides → « 16 mots, 2 mots invalides ignorés » ; réimport / deux leçons / suppression ; Réviser → 15 puzzles, tous des mots de la leçon, cartes enregistrées sous les clés HSK (`女儿|nǚ'ér`). Alignement des boutons de la liste corrigé.
  Décisions : voir « Décisions » (format v1, appariement, session complétée, sauvegarde). Pas d'ajv : le schema sert au LLM, `parseLesson` fait foi. Suppression sans confirmation (la progression reste).
  Écarts : `isStringArray` exporté de hsk.ts (réutilisé) ; `serializeBackup` prend un objet `Backup`.
  Points ouverts : export/import avec leçons couvert par tests, non rejoué en navigateur ; vérif téléphone (étape 3) toujours ouverte ; mots hors HSK (niveau 0) ont des distracteurs pris d'abord parmi les autres mots hors HSK des leçons.
- 2026-11-30 — Étape 6 (Traductions FR). Fait : 10 543 mots traduits (HSK 1–7), 100 % avec `fr`. `scripts/translate-fr.ts` réécrit en fusion seule (`npm run merge:fr`) : clés `h|p` inconnues et tableaux vides ou non textuels refusés et comptés, espaces nettoyés, idempotent (piège vérifié : 1 accepté, 3 refusés). `build-hsk.ts` conserve désormais les `fr` existants lors d'une régénération (vérifié). `parseWords` accepte les 7 fichiers sans perte ; `meaning(…, 'fr')` affiche le FR. `npm run check` vert.
  Écarts : première version via l'API (`@anthropic-ai/sdk`, Opus) écartée à la demande de l'utilisateur (pas de dépendance, pas d'appel API) → traduction faite par Claude Code dans la session, lots de 250 à 480 mots en fichiers temporaires (non commités), fusionnés par le script. Le SDK a été désinstallé et le lockfile restauré.
  Décisions : gloses courtes, 1 à 4 sens par mot (la liste EN de CEDICT est souvent plus longue ; l'UI n'affiche que les 2 premiers) ; notes grammaticales en français entre parenthèses ; polyphones traduits selon leur lecture (还 hái/huán, 得 dé/de/děi, 干 gān/gàn…).
  Relecture : échantillon de particules et de polyphones relu ; 2 corrections (假 jiǎ sans le sens « congé » de jià, 合计 héjì sans le sens de héji). Pas de relecture exhaustive du HSK 7–9 (5 187 mots).
  Points ouverts : vérification navigateur du FR non refaite (couverte par `meaning` + test) ; erreurs ponctuelles possibles dans les gloses du HSK 7–9, corrigeables avec `merge:fr`.
- 2026-12-02 — Étape 7 (PWA & déploiement). Fait : `vite-plugin-pwa` (manifest FR, standalone, theme #3b6fd8, `registerSW.js` injecté, aucun code dans `src/`) ; `public/icon.svg` + PNG 192/512/180 rasterisés par Chrome headless (aucune dépendance image) ; `index.html` : theme-color, icône, apple-touch-icon ; `.github/workflows/deploy.yml` (check puis build puis deploy-pages) ; dépôt public créé par `gh`, Pages activé (mode workflow). `npm run check` vert.
  Vérif locale (preview + Chrome) : manifest valide (start_url/scope `/revisechinois/`), SW contrôle la page, 16 entrées en précache dont les 7 `hsk*.json` ; serveur arrêté → rechargement OK, 7 niveaux chargés.
  Écarts : `npm audit` signale 4 vulnérabilités modérées (glob/minimatch via workbox-build), outillage de build uniquement, rien dans le bundle ; correctif proposé = rétrograder vite-plugin-pwa en 1.1 → ignoré.
  Déploiement : run Actions vert, https://eliepichon.github.io/revisechinois/ et `sw.js` en 200. Annotation « Node.js 20 is deprecated » → actions montées (checkout v7, setup-node v7, upload-pages-artifact v5, deploy-pages v5).
  Points ouverts : installation téléphone + vérif étape 3 (IME, viewport) + export mobile à faire par l'utilisateur.
- 2026-12-03 — Étape 8 (Retours d'usage). Retours utilisateur : « après plusieurs sessions les mots ne changent pas, toujours les 10 mêmes, et des leçons plus courtes » ; « deux hanzi de même pinyin dans les choix : deux bonnes réponses, une seule valide ».
  Causes : `currentStep` bloquait les nouveaux mots tant que les 10 de l'étape n'étaient pas tous en boîte ≥ 4, pendant que les mots réussis partaient en révision (session qui rétrécit) ; la grille de paires n'avait aucun filtre d'homophones (他/她 tā), et le QCM laissait passer les pinyin identiques à l'espacement près et les polyphones (的 `de` face à 地 `dì`, qui se lit aussi `de`).
  Fait : `pickWords` réécrit, `steps`/`currentStep` supprimés ; `clashIn` (session.ts) appliqué aux QCM et aux grilles ; `looseKey` déplacé de lesson.ts à srs.ts ; accueil « Prochaine session » (les 15 mots) à la place de « Étape en cours ». Aucun changement de format : progression existante conservée. 57 tests, `npm run check` vert.
  Vérif : 2 160 sessions simulées sur les vraies données HSK (niveaux 1 à 7, 60 à 95 % de réussite) : toujours 15 mots, 17 164 QCM à 4 choix et 375 grilles, 0 ambiguïté. Navigateur (Chrome desktop) : 10 mots en cours → session de 15 dont 5 nouveaux, session suivante avec 3 nouveaux.
  Points ouverts : après environ 6 à 12 sessions, le plafond de 30 mots en cours met les nouveaux en pause certaines sessions (les mots tournent quand même) → ajuster `NEW_PER_SESSION` / `MAX_STARTED` selon ressenti ; une grille compte 5 mots pour un écran, le nombre d'écrans varie donc encore ; vérifs téléphone des étapes 3 et 7 toujours ouvertes.
- 2026-12-05 — Étape 9 (Import de cours). Brainstorm : option « clé API » écartée (voir Décisions) ; retenus consigne in-app + collage, aperçu, liens LLM préremplis, partage par lien. Fait : `extractJson`, `pinyinWarnings` (lesson.ts), `src/lib/prompt.ts` (consigne FR/EN, `llmLinks`), `src/lib/share.ts` (`encodeLesson`/`decodeLesson`), `LessonImport.svelte` (copier, liens, collage, fichier, aperçu), bouton Partager (`navigator.share` sinon copie), App lit `#lesson=` au démarrage puis efface le hash. 63 tests, `npm run check` vert.
  Vérif navigateur (Chrome desktop) : réponse collée avec texte et ```json → aperçu (3 mots, 还有 háiyòu signalé vs HSK hái yǒu, 1 mot invalide) → import ; lien de partage de la leçon exemple (16 mots, 791 caractères) → aperçu → hash effacé. `claude.ai/new?q=` préremplit sans envoyer ; `chatgpt.com/?q=` envoie aussitôt → consigne complétée : sans cours joint, le LLM demande le cours.
  Écarts : import depuis URL distante remplacé par lien autoportant. `docs/lesson-format.md` ne contient plus la consigne (renvoi vers prompt.ts).
  Points ouverts : pas encore testé avec une vraie réponse LLM sur un PDF de cours ni sur téléphone (case ouverte) ; Partager non cliqué en desktop (feuille de partage système), chemin copie couvert par code seulement.
- 2026-12-08 — Étape 10 (Gestion des leçons). Retours utilisateur : ranger les leçons quand il y en a beaucoup ; progression par leçon ; masquer les leçons maîtrisées ; « toujours 12 mots » à l'import de deux cours différents. Choix utilisateur : dossiers ; maîtrisée = boîte ≥ 6 pour tous les mots, reste masquée.
  Fait : `Lesson.folder` + `parseBody` (garde un dossier non vide), `organizeLessons` (lesson.ts) ; `wordStats` (session.ts, `levelStats` partage `boxOf`) ; `LessonList.svelte` (titre, Réviser, barre, « Options » repliable : dossier avec `datalist`, Partager, Supprimer) ; `Lessons.svelte` groupe par dossier + section maîtrisées ; App : `onfolder`, dossier conservé au réimport ; consigne FR/EN durcie. 66 tests, `npm run check` vert.
  Cause du « 12 mots » : rien ne plafonne côté app (`parseBody` garde tout mot valide, mots ignorés comptés à l'aperçu) → le LLM sélectionnait les mots « clés » ; consigne réécrite (tous les mots, textes/dialogues/exercices inclus, liste complète même longue). Non vérifiable sans les cours de l'utilisateur → case ouverte.
  Vérif navigateur (Chrome desktop, localStorage de test puis restauré) : liste plate sans dossier ; dossier saisi (espaces retirés) → groupes « Sans dossier (1) » / « Manuel 1 (2) », datalist alimentée ; réimport par collage d'une leçon du même titre → dossier conservé ; leçon dont tous les mots sont en boîte 6 → « Leçons maîtrisées (1) », Réviser y lance la session ; barres 1 / 3 cohérentes.
  Écarts : snippet Svelte remplacé par le composant `LessonList` (faux positif sonarjs `no-use-of-empty-return-value` sur `{@render}`), pas de `eslint-disable`.
  Points ouverts : `lessonWords` recalculé par leçon à chaque rendu (`ponytail:` dans Lessons.svelte) ; une leçon masquée ne signale pas ses révisions dues.
  Suite (même jour) : l'utilisateur a fourni les deux cours (slides HSK4 第五课, PDF de notes S08). Lecture : les slides annoncent « 生词 12 个 » et en listent 12 → le LLM avait raison ; le PDF n'a aucune liste (phrases d'exemple et d'exercice) → 12 arbitraire. La consigne « tous les mots » aurait donné ~40 mots pour les slides et 100+ pour le PDF (noms propres, 我, 的). Choix utilisateur : liste du cours si elle existe, sinon tous les mots sauf noms propres. Cours rangés dans `fixtures/courses/` (git-ignoré).
  Suite 2 : réponse LLM réelle pour le PDF S08 (consigne « tous les mots ») → 181 mots, 0 ignoré, aucun nom propre ; commitée (`fixtures/lessons/s08-llm.json`) et testée. Sur les vraies données HSK, 一边 yìbiān, 一起 yìqǐ étaient signalés et passaient en niveau 0 (progression non partagée) : sandhi de 一/不 écrit comme dans le cours → `citationKey` (test de régression d'abord). Reste signalé : 合同 hétong vs HSK hétóng (vraie variante). Retour utilisateur : « le vrai but est d'identifier le vocabulaire nouveau / du thème, pas celui qui est déjà commun » → consigne sans liste réécrite (thème + mots nouveaux pour le niveau, mots courants exclus). La fixture S08 date de la consigne précédente (plus large), elle sert à tester l'import, pas la sélection.
  Points ouverts : formes en 儿 du HSK (玩儿, 聊天儿 ?) non appariées à 玩, 聊天 des cours → niveau 0.
  Suite 3 : réponse LLM des slides HSK4 (cours avec liste 生词) → exactement les 12 mots de la liste, tous HSK, 0 avertissement ; fixture `fixtures/lessons/hsk4-l5-llm.json`. Test commun aux deux fixtures sur les vraies données HSK (nombre de mots, 0 ignoré, mots hors HSK, avertissements : seul 合同 pour S08) ; le sandhi y fait passer 一边, 一起, 一下 au HSK.
