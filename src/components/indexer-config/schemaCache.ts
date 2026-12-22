import type { ConfigField } from "@/api/types";

import { isSecretField } from "./fields";

const PREFIX = "jackett-ui:config-schema:";

/**
 * Strips secrets, hidden tokens and captcha images so only the reusable form
 * structure (plus non-secret defaults like sitelink) is stored in localStorage.
 */
export function stripSensitiveFields(fields: readonly ConfigField[]): ConfigField[] {
  return fields.map((f) => {
    if (f.type === "displayimage") return { ...f, value: "" };
    if (f.type === "hiddendata") return { ...f, value: "" };
    if ((f.type === "password" || f.type === "inputstring") && isSecretField(f)) return { ...f, value: "" };
    return { ...f };
  });
}

export function loadConfigSchema(id: string): ConfigField[] | null {
  try {
    const raw = window.localStorage.getItem(PREFIX + id);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    for (const item of parsed) {
      if (!item || typeof item !== "object" || typeof (item as { type?: unknown }).type !== "string") return null;
    }
    return parsed as ConfigField[];
  } catch {
    return null;
  }
}

export function saveConfigSchema(id: string, fields: readonly ConfigField[]): void {
  try {
    if (!fields.length) return;
    window.localStorage.setItem(PREFIX + id, JSON.stringify(stripSensitiveFields(fields)));
  } catch {
    // Ignore storage quota / privacy mode failures.
  }
}

export function clearConfigSchema(id?: string): void {
  try {
    if (id !== undefined) {
      window.localStorage.removeItem(PREFIX + id);
      return;
    }
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(PREFIX)) keys.push(k);
    }
    for (const k of keys) window.localStorage.removeItem(k);
  } catch {
    // Ignore.
  }
}
