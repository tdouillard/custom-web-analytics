# Changelog

One version per change that users can notice, newest first. A feature bumps the minor version (0.x.0), a fix bumps the
patch version (0.x.y). Documentation, CI and other internal changes have no version. The version at the top is the one
in `package.json` and `package-lock.json`; the app shows it at the bottom of every page.

Versions before 0.4.0 were numbered afterwards from the commit history: the app said 0.1.0 until then.

## 0.6.0 - 2026-12-28

### Minor Changes

- The What's new panel shows the changes in the app's language: English, French or German.

## 0.5.0 - 2026-12-28

### Minor Changes

- The version opens a What's new panel with the changes of each version.

### Patch Changes

- With several tabs open, renewing the session in one no longer signs the others out, and signing out ends the session on this device only.

## 0.4.0 - 2026-12-27

### Minor Changes

- The app shows its version at the bottom of every page.

## 0.3.0 - 2026-12-21

### Minor Changes

- An "All sites" entry, first in the site picker and the default on a new device, shows the totals of all the sites with one chart per site. A card opens that site. (`ce704e3`)

## 0.2.1 - 2026-12-21

### Patch Changes

- The header and the page span the full width of the screen, with no empty column on the side. (`aae0466`)

## 0.2.0 - 2026-12-21

### Minor Changes

- When the sites are synced, the Hub and the Hub's projects that have a website are registered as sites too. (`d21ca26`)

## 0.1.0 - 2026-12-21

### Minor Changes

- First version: privacy-friendly page-view stats for the tdouillard.fr apps, with the `s.js` tracker and a dashboard for the members of the Hub `stats` app. (`b272613`)
