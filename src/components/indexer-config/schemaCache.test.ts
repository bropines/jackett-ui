import { readFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import type { ConfigField } from "@/api";

import { clearConfigSchema, loadConfigSchema, saveConfigSchema, stripSensitiveFields } from "./schemaCache";

const rutracker = JSON.parse(readFileSync(join(process.cwd(), "contract/config-rutracker.json"), "utf8")) as ConfigField[];

afterEach(() => clearConfigSchema());

describe("schemaCache", () => {
  it("strips passwords, hidden tokens and captcha images while keeping non-secret fields", () => {
    const sample: ConfigField[] = [
      ...rutracker.map((f): ConfigField => {
        if (f.type === "inputstring" && f.id === "username") return { ...f, value: "alice" };
        if (f.type === "inputstring" && f.id === "password") return { ...f, value: "super-secret" };
        return f;
      }),
      { id: "tok", type: "hiddendata", name: "Token", value: "csrf-123" },
      { id: "cap", type: "displayimage", name: "Captcha", value: "data:image/png;base64,AAA" },
    ];

    const stripped = stripSensitiveFields(sample);
    expect(stripped.find((f) => f.id === "username")).toMatchObject({ value: "alice" });
    expect(stripped.find((f) => f.id === "password")).toMatchObject({ value: "" });
    expect(stripped.find((f) => f.id === "tok")).toMatchObject({ value: "" });
    expect(stripped.find((f) => f.id === "cap")).toMatchObject({ value: "" });
  });

  it("round-trips schemas through localStorage and ignores corrupt entries", () => {
    expect(loadConfigSchema("rutracker")).toBeNull();
    saveConfigSchema("rutracker", rutracker);
    const loaded = loadConfigSchema("rutracker");
    expect(loaded).not.toBeNull();
    expect(loaded?.map((f) => f.id)).toEqual(rutracker.map((f) => f.id));

    window.localStorage.setItem("jackett-ui:config-schema:bad", "{not-json");
    expect(loadConfigSchema("bad")).toBeNull();
    window.localStorage.setItem("jackett-ui:config-schema:empty", "[]");
    expect(loadConfigSchema("empty")).toBeNull();
  });
});
