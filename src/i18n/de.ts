import type { MessageKey } from "./en";

export const de: Record<MessageKey, string> = {
  "header.signIn": "Anmelden",
  "header.signOut": "Abmelden",
  "header.account": "Konto",
  "header.openHub": "Hub öffnen",
  "header.language": "Sprache",
  "header.theme": "Design",
  "header.light": "Hell",
  "header.dark": "Dunkel",
  "header.menu": "Menü",
  "header.signedInAs": "Angemeldet als",
  "header.notSignedIn": "Nicht angemeldet",

  "gate.unconfigured.title": "Nicht konfiguriert",
  "gate.unconfigured.text":
    "Setzen Sie SUPABASE_URL und SUPABASE_PUBLISHABLE_KEY (siehe .env.example) und erstellen Sie die Anwendung neu. Ohne sie können keine Daten geladen werden.",
  "gate.signedOut.title": "Anmelden, um Ihre Statistiken zu sehen",
  "gate.signedOut.text": "Das Dashboard ist für die Personen gedacht, die die erfassten Websites betreuen.",
  "gate.signedOut.button": "Mit dem Hub anmelden",
  "gate.noAccess.title": "Kein Zugang",
  "gate.noAccess.text":
    "{app} ist nur für eingeladene Personen. Bitten Sie eine Administratorin oder einen Administrator um Zugang.",
  "gate.noAccess.back": "Zurück zum Hub",

  "footer.version": "Version {version}",

  "view.title": "Zugriffe",
  "view.sub": "Seitenaufrufe und Besucher, ohne Cookies und ohne personenbezogene Daten.",

  "filter.site": "Website",
  "filter.allSites": "Alle Websites",
  "filter.period": "Zeitraum",
  "filter.refresh": "Aktualisieren",
  "range.24h": "24 h",
  "range.7d": "7 T",
  "range.30d": "30 T",
  "range.90d": "90 T",

  "state.loading": "Statistiken werden geladen…",
  "state.error": "Die Statistiken konnten nicht geladen werden.",
  "state.retry": "Erneut versuchen",
  "state.noRows": "Keine Daten für diesen Zeitraum.",
  "error.action": "Das hat nicht funktioniert: {message}",

  "kpi.views": "Aufrufe",
  "kpi.visitors": "Besucher",
  "kpi.visitorsHint": "eindeutig pro Tag",
  "kpi.perVisitor": "Aufrufe pro Besucher",
  "kpi.topPage": "Meistbesuchte Seite",
  "kpi.none": "—",

  "chart.title": "Aufrufe im Zeitverlauf",
  "chart.views": "Aufrufe",
  "chart.visitors": "Besucher",
  "chart.tooltip": "{date}: {views} Aufrufe, {visitors} Besucher",

  "overview.title": "Websites",
  "overview.views": "Aufrufe, alle Websites",
  "overview.visitors": "Besucher, alle Websites",
  "overview.visitorsHint": "eindeutig pro Tag und Website",
  "overview.sites": "Websites",
  "overview.topSite": "Meistbesuchte Website",
  "overview.cardMeta": "{views} Aufrufe · {visitors} Besucher",
  "overview.open": "Statistiken von {name} öffnen",
  "overview.chart": "{name}: Aufrufe im Zeitverlauf",

  "breakdown.pages": "Seiten",
  "breakdown.referrers": "Herkunft",
  "breakdown.browsers": "Browser",
  "breakdown.os": "Betriebssysteme",
  "breakdown.devices": "Geräte",
  "breakdown.langs": "Sprachen",
  "breakdown.timezones": "Zeitzonen",
  "row.direct": "Direkt oder unbekannt",
  "row.unknown": "Unbekannt",
  "device.phone": "Smartphone",
  "device.tablet": "Tablet",
  "device.desktop": "Desktop",

  "sitesEmpty.admin.title": "Noch keine Website",
  "sitesEmpty.admin.text":
    "Fügen Sie unten in der Karte Sites eine Website hinzu und kopieren Sie danach ihr Snippet in die Seiten.",
  "sitesEmpty.member.text":
    "Noch wird keine Website erfasst. Bitten Sie eine Administratorin oder einen Administrator, eine hinzuzufügen.",

  "sites.title": "Sites",
  "sites.none": "Noch keine Website.",
  "sites.edit": "Bearbeiten",
  "sites.delete": "Löschen",
  "sites.deleteConfirm": "Die Website {id} und alle ihre Aufrufe löschen? Das lässt sich nicht rückgängig machen.",
  "sites.deleted": "Website gelöscht.",
  "sites.saved": "Website gespeichert.",
  "sites.id": "Kennung",
  "sites.name": "Name",
  "sites.origins": "Erlaubte Ursprünge, durch Kommas getrennt",
  "sites.originsHint": "Zum Beispiel https://example.com, https://www.example.com",
  "sites.save": "Website speichern",
  "sites.snippet": "Snippet für {id}",
  "sites.snippetNote":
    "Fügen Sie es in die Seiten der Website ein. Die Content-Security-Policy des Hosts braucht script-src https://stats.tdouillard.fr und connect-src https://*.supabase.co.",
  "sites.problem.id":
    "Verwenden Sie 1 bis {max} Kleinbuchstaben, Ziffern, - oder _, beginnend mit einem Buchstaben oder einer Ziffer.",
  "sites.problem.name": "Geben Sie einen Namen mit höchstens {max} Zeichen ein.",
  "sites.problem.originsEmpty": "Geben Sie mindestens einen Ursprung ein.",
  "sites.problem.originsInvalid": "Jeder Ursprung muss die Form https://host ohne Pfad haben: {list}",
};
