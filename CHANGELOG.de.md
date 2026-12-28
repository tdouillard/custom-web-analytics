# Changelog

Diese Seite ist eine Übersetzung von CHANGELOG.md, der maßgeblichen Quelle.

Eine Version pro Änderung, die man bemerkt, neueste zuerst. Eine Neuerung erhöht die Minor-Version (0.x.0), eine Korrektur die Patch-Version (0.x.y). Dokumentation, CI und andere interne Änderungen haben keine Version. Die Version ganz oben ist die aus `package.json` und `package-lock.json`; die App zeigt sie unten auf jeder Seite an.

Die Versionen vor 0.4.0 wurden nachträglich aus der Commit-Historie nummeriert: Bis dahin zeigte die App 0.1.0 an.

## 0.6.0 - 2026-12-28

### Minor Changes

- Das Fenster „Neuigkeiten“ zeigt die Änderungen in der Sprache der App: Englisch, Französisch oder Deutsch.

## 0.5.0 - 2026-12-28

### Minor Changes

- Die Version öffnet „Neuigkeiten“ mit den Änderungen jeder Version.

### Patch Changes

- Bei mehreren geöffneten Tabs meldet das Erneuern der Sitzung in einem Tab die anderen nicht mehr ab, und Abmelden beendet die Sitzung nur auf diesem Gerät.

## 0.4.0 - 2026-12-27

### Minor Changes

- Die App zeigt ihre Version unten auf jeder Seite an.

## 0.3.0 - 2026-12-21

### Minor Changes

- Ein Eintrag „Alle Websites“, oben in der Website-Auswahl und auf einem neuen Gerät standardmäßig gewählt, zeigt die Summen aller Websites mit einem Diagramm pro Website. Eine Karte öffnet diese Website. (`ce704e3`)

## 0.2.1 - 2026-12-21

### Patch Changes

- Kopfzeile und Seite nutzen die ganze Breite des Bildschirms, ohne leere Spalte an den Seiten. (`aae0466`)

## 0.2.0 - 2026-12-21

### Minor Changes

- Bei der Synchronisierung der Websites werden auch das Hub und die Projekte des Hubs mit einer Website als Websites erfasst. (`d21ca26`)

## 0.1.0 - 2026-12-21

### Minor Changes

- Erste Version: datenschutzfreundliche Seitenaufruf-Statistiken für die Apps von tdouillard.fr, mit dem Tracking-Skript `s.js` und einem Dashboard für die Mitglieder der `stats`-App des Hubs. (`b272613`)
