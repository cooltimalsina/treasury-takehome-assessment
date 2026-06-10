import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Alcohol Label Verification | Treasury Assessment",
  description: "AI-powered alcohol label verification for TTB compliance agents",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-treasury-gold">
                Treasury / TTB Prototype
              </p>
              <h1 className="text-lg font-semibold text-treasury-navy">Alcohol Label Verification</h1>
            </div>
            <p className="hidden text-sm text-slate-500 sm:block">No permanent storage · Textract OCR</p>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
