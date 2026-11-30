Notre projet est de créer une petite app pour m'aider à réviser le chinois
Ma difficulté principale : apprendre du vocabulaire pinyin<>HanZe
Le principe : des petits exercices, duoliguo-style, avec seulement du matching entre un mot chinois et son pinyin et inversement.
La liste des mots dois pouvoir être récupérer sur les bases HSK. On utilise à la fois les carateres simples et les mots de 2 voir 3 caracteres. Pas de phrases completes, pas de sons.
Le principe : on mélange des mots et on envois plein de petits puzzle ou il faut choisir la bonne correspondance parmis plusieurs choix.
Une fois que un mot est correcté "matché" plusieurs fois, on augmente la difficulté pour ce mot et la prochaine étape consiste à l'écrire directement en utilisant le clavier téléphone - comme les clavier en chinois sont basés sur le pinyin, il faut d'abord le taper en pinyin puis selectionner le bon caractere, donc pour l'application on demande juste de recopier le mot sans copier-coller.
La traduction s'affiche quand on donne une réponse, pour l'associer à la fois avec la caractere et le pinyin. Si on blqoue sur un caractere, un bouton permet d'afficher la traduction pour s'aider.
L'application supporte la traduction en Francais ou Anglais selon le choix utilisateur (réglable, défault sur la locale)
Un systeme permet de diminuer la fréquence des mots si ils sont maitrisés. Ils reviennent rarement pour favoriser la mémorisation mais laissent la place aux nouveaux mots.

On integre au fur et à mesure les nouveaux mots en suivant le programme HSK.
L'utilisateur peut choisir de commencer à un niveau plus élevé (selection, HSK 2, 3...), les mots des cours précédents sont alors considérés maitrisés (possible de revenir sur cette decision)

Un niveau HSk sera découpé en petites étapes avec à chaque fois quelques mots de plus.

Coté techno, j'aimerais opter pour quelque chose de simple qui nécéssite peu de build. Progressive web app par exemple. Le minimum de framework. Etudions cela enssembles.

Second mode : révision. Un skill de LLM, encore hors-scope de ce sujet, proposera de lire une lecon (pdf, word...) qui a été étudiée en cours, et transformer celle-ci en une base de mots que l'on pourra réviser avec l'application.
Ce mode permet donc d'importer un fichier de lecon et de le réviser.
Il faudra documenter le format des lecons pour que le LLM puisse transformer correctement une lecon.

Commencons par diocuter du plan. Pose-moi des questionss jusqu'a ce qu'on ai une compréhenssion commune du sujet.
