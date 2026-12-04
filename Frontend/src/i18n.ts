import { initReactI18next } from "react-i18next";
import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import en from "@/i18n/locales/en.json";
import zhHK from "@/i18n/locales/zh-HK.json";

export const LANGUAGES = [
  { code: "en", label: "English", shortLabel: "EN" },
  { code: "zh-HK", label: "繁體中文", shortLabel: "繁" },
] as const;

export type AppLanguage = (typeof LANGUAGES)[number]["code"];

const LANGUAGE_COOKIE_KEY = "i18next";
const LANGUAGE_STORAGE_KEY = "i18nextLng";

function hasCookieLanguagePreference(): boolean {
  if (typeof document === "undefined") return false;

  try {
    return document.cookie
      .split(";")
      .some((cookie) => cookie.trim().startsWith(`${LANGUAGE_COOKIE_KEY}=`));
  } catch {
    return false;
  }
}

function hasStoredLanguagePreference(): boolean {
  if (typeof window === "undefined") return false;
  if (hasCookieLanguagePreference()) return true;

  try {
    return window.localStorage.getItem(LANGUAGE_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

const hadStoredLanguagePreference = hasStoredLanguagePreference();

await i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { common: en },
      "zh-HK": { common: zhHK },
    },
    supportedLngs: ["en", "zh-HK"],
    load: "currentOnly",
    fallbackLng: {
      "en-US": ["en"],
      "en-GB": ["en"],
      "zh-TW": ["zh-HK"],
      "zh-CN": ["zh-HK"],
      zh: ["zh-HK"],
      default: ["zh-HK"],
    },
    detection: {
      order: ["querystring", "cookie", "localStorage", "navigator"],
      caches: ["cookie", "localStorage"],
      lookupCookie: LANGUAGE_COOKIE_KEY,
      lookupLocalStorage: LANGUAGE_STORAGE_KEY,
      lookupQuerystring: "lng",
    },
    ns: ["common"],
    defaultNS: "common",
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
    debug: import.meta.env.DEV && import.meta.env.MODE !== "test",
  });

let didInitializeLanguageFromDocument = false;

function supportedLanguage(
  value: string | null | undefined,
): AppLanguage | undefined {
  return LANGUAGES.find((language) => language.code === value)?.code;
}

function queryLanguage(): AppLanguage | undefined {
  if (typeof window === "undefined") return undefined;

  try {
    const search = new URLSearchParams(window.location.search);
    return supportedLanguage(search.get("lng"));
  } catch {
    return undefined;
  }
}

export async function initializeLanguageFromDocument(): Promise<void> {
  if (
    didInitializeLanguageFromDocument ||
    typeof window === "undefined" ||
    typeof document === "undefined"
  ) {
    return;
  }

  didInitializeLanguageFromDocument = true;

  const requestedLanguage = queryLanguage();
  if (requestedLanguage) {
    if (i18n.language !== requestedLanguage) {
      await i18n.changeLanguage(requestedLanguage);
    }
    return;
  }

  if (hadStoredLanguagePreference) return;

  const documentLanguage = supportedLanguage(document.documentElement?.lang);
  if (documentLanguage && i18n.language !== documentLanguage) {
    await i18n.changeLanguage(documentLanguage);
  }
}

export default i18n;
