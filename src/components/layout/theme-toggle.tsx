"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useState } from "react";
import { THEME_COOKIE, type ThemeChoice } from "@/components/layout/theme";

const OPTIONS: { value: ThemeChoice; label: string; Icon: typeof Sun }[] = [
  { value: "light", label: "روشن", Icon: Sun },
  { value: "dark", label: "تیره", Icon: Moon },
  { value: "system", label: "خودکار", Icon: Monitor },
];

/** Applies the theme to the page and stores it in a first-party cookie (read by the server for first paint). */
function applyTheme(value: ThemeChoice) {
  document.documentElement.dataset.theme = value;
  const maxAge = 60 * 60 * 24 * 365;
  document.cookie = `${THEME_COOKIE}=${value}; path=/; max-age=${maxAge}; samesite=lax`;
}

/** Stores the theme choice in a first-party cookie so the server can render the right theme on first paint. */
export function ThemeToggle({ initial }: { initial: ThemeChoice }) {
  const [current, setCurrent] = useState<ThemeChoice>(initial);

  function choose(value: ThemeChoice) {
    setCurrent(value);
    applyTheme(value);
  }

  return (
    <div role="group" aria-label="انتخاب تم نمایش" className="inline-flex rounded-control border border-line bg-surface p-0.5">
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = current === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => choose(value)}
            aria-pressed={active}
            aria-label={`تم ${label}`}
            title={`تم ${label}`}
            className={`inline-flex size-9 items-center justify-center rounded-control transition-colors ${
              active ? "bg-brand text-on-brand" : "text-muted hover:text-fg"
            }`}
          >
            <Icon aria-hidden={true} className="size-4" />
          </button>
        );
      })}
    </div>
  );
}
