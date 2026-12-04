import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const LANGUAGE_COOKIE_KEY = "i18next";
const LANGUAGE_STORAGE_KEY = "i18nextLng";

function clearLanguagePreference() {
  document.cookie = `${LANGUAGE_COOKIE_KEY}=; Max-Age=0; Path=/`;
  localStorage.removeItem(LANGUAGE_STORAGE_KEY);
}

async function reloadI18n() {
  vi.resetModules();
  return import("@/i18n.ts");
}

describe("language cookie preference", () => {
  beforeEach(() => {
    clearLanguagePreference();
  });

  afterEach(() => {
    clearLanguagePreference();
    window.history.replaceState({}, "", "/");
    vi.resetModules();
  });

  it("persists language changes in the cookie and localStorage", async () => {
    const { default: i18n } = await reloadI18n();

    await i18n.changeLanguage("zh-HK");

    expect(document.cookie).toContain(`${LANGUAGE_COOKIE_KEY}=zh-HK`);
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("zh-HK");
  });

  it("restores the cookie language after a reload without localStorage", async () => {
    document.cookie = `${LANGUAGE_COOKIE_KEY}=zh-HK; Path=/`;

    const { default: i18n } = await reloadI18n();

    expect(i18n.language).toBe("zh-HK");
  });

  it("reads the cookie before a stale localStorage preference", async () => {
    document.cookie = `${LANGUAGE_COOKIE_KEY}=zh-HK; Path=/`;
    localStorage.setItem(LANGUAGE_STORAGE_KEY, "en");

    const { default: i18n } = await reloadI18n();

    expect(i18n.language).toBe("zh-HK");
  });
});
