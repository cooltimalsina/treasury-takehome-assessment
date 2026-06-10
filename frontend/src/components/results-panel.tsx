"use client";

import type { AnalysisResult, IssueSeverity } from "@/types/api";
import { StatusBadge } from "@/components/status-badge";

const SEVERITY_ORDER: IssueSeverity[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];

type Props = { result: AnalysisResult | null; loading: boolean; error: string | null };

export function ResultsPanel({ result, loading, error }: Props) {
  if (loading) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm" aria-live="polite">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-treasury-navy border-t-transparent" />
          <p className="text-lg font-semibold text-treasury-navy">Analyzing label…</p>
          <p className="max-w-md text-sm text-slate-500">
            Running OCR with AWS Textract and comparing fields against your application data. This usually takes a few
            seconds.
          </p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="rounded-xl border border-red-200 bg-red-50 p-6" role="alert">
        <p className="font-semibold text-red-800">Analysis failed</p>
        <p className="mt-1 text-sm text-red-700">{error}</p>
      </section>
    );
  }

  if (!result) {
    return (
      <section className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
        Upload a label and click <strong>Analyze Label</strong> to see verification results.
      </section>
    );
  }

  const issuesBySeverity = SEVERITY_ORDER.map((sev) => ({
    severity: sev,
    items: result.issues.filter((i) => i.severity === sev),
  })).filter((g) => g.items.length > 0);

  const gov = result.governmentWarning;

  return (
    <section className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Overall status</p>
            <div className="mt-1">
              <StatusBadge status={result.overallStatus} />
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Confidence</p>
            <p className="text-xl font-semibold">{(result.confidence * 100).toFixed(0)}%</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Processing time</p>
            <p className="text-xl font-semibold">{(result.processingTimeMs / 1000).toFixed(1)}s</p>
          </div>
        </div>
      </div>

      {gov ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="font-semibold text-treasury-navy">Government Warning (strict)</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <CheckRow ok={gov.present} label="Warning present on label" />
            <CheckRow ok={gov.prefixUppercase} label='Prefix exactly "GOVERNMENT WARNING:" (uppercase)' />
            <CheckRow ok={gov.textExact} label="Warning text matches required federal wording" />
          </ul>
          {gov.extractedSnippet ? (
            <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">{gov.extractedSnippet}</p>
          ) : null}
        </div>
      ) : null}

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm overflow-x-auto">
        <h3 className="font-semibold text-treasury-navy">Field comparison</h3>
        <table className="mt-4 w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b text-xs uppercase text-slate-500">
              <th className="py-2 pr-4">Field</th>
              <th className="py-2 pr-4">Submitted</th>
              <th className="py-2 pr-4">Extracted</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2 pr-4">Conf.</th>
              <th className="py-2">Notes</th>
            </tr>
          </thead>
          <tbody>
            {result.checks.map((c) => (
              <tr key={c.field} className="border-b border-slate-100">
                <td className="py-3 pr-4 font-medium">{c.field}</td>
                <td className="py-3 pr-4 text-slate-600">{c.submittedValue}</td>
                <td className="py-3 pr-4 text-slate-600">{c.extractedValue}</td>
                <td className="py-3 pr-4">
                  <StatusBadge status={c.status} />
                </td>
                <td className="py-3 pr-4">{(c.confidence * 100).toFixed(0)}%</td>
                <td className="py-3 text-slate-500">{c.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {issuesBySeverity.length > 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="font-semibold text-treasury-navy">Issues</h3>
          <div className="mt-4 space-y-4">
            {issuesBySeverity.map((g) => (
              <div key={g.severity}>
                <p className="text-xs font-bold uppercase text-slate-500">{g.severity}</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                  {g.items.map((i, idx) => (
                    <li key={`${i.field}-${idx}`}>
                      <span className="font-medium">{i.field}:</span> {i.message}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <details className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
        <summary className="cursor-pointer font-medium text-treasury-navy">Extracted OCR text</summary>
        <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
          {result.extractedText || "(empty)"}
        </pre>
      </details>
    </section>
  );
}

function CheckRow({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className={`flex items-center gap-2 ${ok ? "text-emerald-700" : "text-red-700 font-medium"}`}>
      <span aria-hidden>{ok ? "✓" : "✗"}</span>
      {label}
    </li>
  );
}
