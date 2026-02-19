"use client";

import React, { createContext, useContext, useState } from "react";
import { id } from "./id";
import { en } from "./en";
import { Dictionary } from "./id";

type Locale = "id" | "en";

const dictionaries: Record<Locale, Dictionary> = { id, en };

interface I18nContextType {
  locale: Locale;
  t: Dictionary;
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18nContextType>({
  locale: "id",
  t: id,
  setLocale: () => {},
});

export function I18nProvider({
  children,
  defaultLocale = "id",
}: {
  children: React.ReactNode;
  defaultLocale?: Locale;
}) {
  const [locale, setLocale] = useState<Locale>(defaultLocale);
  const t = dictionaries[locale];

  return (
    <I18nContext.Provider value={{ locale, t, setLocale }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
