"use client";

import { ThemeProvider } from "next-themes";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "@/contexts/AuthContext";
import { I18nProvider } from "@/lib/i18n";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
      <AuthProvider>
        <I18nProvider>
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              className: "!bg-white dark:!bg-gray-800 !text-gray-900 dark:!text-gray-100 !shadow-lg",
              duration: 4000,
            }}
          />
        </I18nProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
