import type { Metadata } from "next";
import { getPublicSiteSettings } from "@/features/settings/service";
import { DEFAULT_FAQ } from "@/features/settings/faq";

export const metadata: Metadata = { title: "سؤالات متداول" };

export default async function FaqPage() {
  const settings = await getPublicSiteSettings();
  const items = settings["content.faq"]?.length ? settings["content.faq"] : DEFAULT_FAQ;
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 md:py-14">
      <h1>سؤالات متداول</h1>
      <ul className="mt-8 flex flex-col gap-3">
        {items.map((item) => (
          <li key={item.question}>
            <details className="rounded-card border border-line bg-surface p-4 open:bg-elevated">
              <summary className="cursor-pointer font-semibold">{item.question}</summary>
              <p className="mt-3 leading-8 text-muted">{item.answer}</p>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
