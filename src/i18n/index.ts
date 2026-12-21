/* UI strings. The language is the Hub's (set by main.ts from getLang(auth.user)); `t` falls back to English. */
import type { HubLang } from "hub/kit";
import { en, type MessageKey } from "./en";
import { fr } from "./fr";
import { de } from "./de";

const DICTS: Record<HubLang, Record<MessageKey, string>> = { en, fr, de };

let current: HubLang = "en";

/* Sets the language used by `t`. Returns true when it changed (the caller re-renders then). */
export function setLanguage(lang: HubLang): boolean {
  if (lang === current) return false;
  current = lang;
  return true;
}

export function language(): HubLang {
  return current;
}

/* `{name}` placeholders are replaced by `vars.name`; a placeholder without a value is left as it is. */
export function t(key: MessageKey, vars: Record<string, string | number> = {}): string {
  const text = DICTS[current][key] ?? en[key];
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match));
}

export type { MessageKey } from "./en";
export { DICTS };
