"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import type { ThemeChoice } from "@/components/layout/theme";

export type NavLink = { href: string; label: string };

/**
 * Mobile drawer. Keyboard: Escape closes it, focus moves into the panel on open and returns to the trigger on close.
 */
export function MobileNav({ links, accountLinks, theme, logoutSlot }: {
  links: NavLink[];
  accountLinks: NavLink[];
  theme: ThemeChoice;
  logoutSlot: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const [openedOnPath, setOpenedOnPath] = useState(pathname);

  // Close the drawer when the route changes (state adjusted during render, not in an effect).
  if (openedOnPath !== pathname) {
    setOpenedOnPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const first = panelRef.current?.querySelector<HTMLElement>("a, button");
    first?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "بستن منو" : "باز کردن منو"}
        className="inline-flex size-11 items-center justify-center rounded-control border border-line bg-surface"
      >
        {open ? <X aria-hidden={true} className="size-5" /> : <Menu aria-hidden={true} className="size-5" />}
      </button>
      {open ? (
        <div className="fixed inset-0 top-[60px] z-40 bg-bg/95" id={panelId} ref={panelRef}>
          <nav aria-label="منوی موبایل" className="flex h-full flex-col gap-6 overflow-y-auto p-4 pb-10">
            <ul className="flex flex-col gap-1">
              {links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="block rounded-control px-3 py-3 text-lg font-semibold no-underline text-fg hover:bg-elevated">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-2 border-t border-line pt-4">
              {accountLinks.map((link) => (
                <Link key={link.href} href={link.href} className={buttonClasses("secondary", "md")}>
                  {link.label}
                </Link>
              ))}
              {logoutSlot}
            </div>
            <div className="flex items-center justify-between border-t border-line pt-4">
              <span className="text-sm text-muted">نمایش</span>
              <ThemeToggle initial={theme} />
            </div>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
