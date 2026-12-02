import { Inter } from "next/font/google";

// To use your own font, swap this loader (next/font/google or next/font/local) and keep a
// `variable` that `--font-sans` in app.css reads. See DESIGN.md.
// Headings use the `font-heading` class: for a second family, load it here, add its
// `.variable` to every `<body>` that has this one (the layouts, global-error,
// global-not-found) and point `--font-heading` in app.css at that variable.
export const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});
