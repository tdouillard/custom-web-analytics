# Changelog

Cette page est la traduction de CHANGELOG.md, qui reste la source.

Une version par changement que l'on peut remarquer, la plus récente en premier. Une nouveauté augmente la version mineure (0.x.0), une correction la version de correctif (0.x.y). La documentation, la CI et les autres changements internes n'ont pas de version. La version en haut est celle de `package.json` et `package-lock.json` ; l'application l'affiche en bas de chaque page.

Les versions antérieures à 0.4.0 ont été numérotées après coup, à partir de l'historique des commits : l'application affichait 0.1.0 jusque-là.

## 0.6.0 - 2026-12-28

### Minor Changes

- Le panneau « Nouveautés » affiche les changements dans la langue de l'application : anglais, français ou allemand.

## 0.5.0 - 2026-12-28

### Minor Changes

- La version ouvre le panneau « Nouveautés », avec les changements de chaque version.

### Patch Changes

- Avec plusieurs onglets ouverts, renouveler la session dans l'un ne déconnecte plus les autres, et se déconnecter ne met fin à la session que sur cet appareil.

## 0.4.0 - 2026-12-27

### Minor Changes

- L'application affiche sa version en bas de chaque page.

## 0.3.0 - 2026-12-21

### Minor Changes

- Une entrée « Tous les sites », en tête du sélecteur de site et par défaut sur un nouvel appareil, affiche les totaux de tous les sites, avec un graphique par site. Une carte ouvre ce site. (`ce704e3`)

## 0.2.1 - 2026-12-21

### Patch Changes

- L'en-tête et la page occupent toute la largeur de l'écran, sans colonne vide sur les côtés. (`aae0466`)

## 0.2.0 - 2026-12-21

### Minor Changes

- Lors de la synchronisation des sites, le Hub et les projets du Hub qui ont un site sont aussi enregistrés comme sites. (`d21ca26`)

## 0.1.0 - 2026-12-21

### Minor Changes

- Première version : statistiques de pages vues respectueuses de la vie privée pour les applications de tdouillard.fr, avec le script de suivi `s.js` et un tableau de bord pour les membres de l'application `stats` du Hub. (`b272613`)
