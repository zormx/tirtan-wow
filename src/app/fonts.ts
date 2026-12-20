import localFont from "next/font/local";

// Vazirmatn is self-hosted (public/fonts). Variable font covers weights 100-900 in one file.
export const vazir = localFont({
  src: [{ path: "../../public/fonts/Vazirmatn-Variable.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-vazir",
  display: "swap",
  preload: true,
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});
