"use client";

import { useState } from "react";
import { batchAnalyze } from "@/lib/api";
import { validateUploadFile } from "@/lib/validation";
import type { ApplicationFormData, BatchAnalysisResponse, BatchResultItem } from "@/types/api";
import { StatusBadge } from "@/components/status-badge";
import { ResultsPanel } from "@/components/results-panel";

type Props = { application: ApplicationFormData };

export function BatchUploadPanel({ application }: Props) {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<BatchAnalysisResponse | null>(null);
  const [selected, setSelected] = useState<BatchResultItem | null>(null);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const next: File[] = [];
    for (const f of Array.from(list)) {
      const err = validateUploadFile(f);
      if (!err) next.push(f);
    }
    setFiles((prev) => [...prev, ...next].slice(0, 20));
  };

  const runBatch = async () => {
    if (files.length === 0) return;
    setLoading(true);
    setError(null);
    setResponse(null);
    setSelected(null);
    try {
      const res = await batchAnalyze(application, files);
      setResponse(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Batch failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-base font-semibold text-treasury-navy">Batch upload (prototype)</h2>
      <p className="mt-1 text-sm text-slate-500">
        Processes up to 20 labels sequentially. Production would enqueue jobs to SQS.
      </p>

      <input
        type="file"
        multiple
        accept=".png,.jpg,.jpeg,.pdf"
        className="mt-4 block w-full text-sm"
        onChange={(e) => addFiles(e.target.files)}
      />

      {files.length > 0 ? (
        <p className="mt-2 text-sm text-slate-600">{files.length} file(s) selected</p>
      ) : null}

      <button
        type="button"
        disabled={loading || files.length === 0}
        onClick={runBatch}
        className="mt-4 rounded-lg bg-treasury-navy px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
      >
        {loading ? "Processing batch…" : "Run batch analysis"}
      </button>

      {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}

      {response ? (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap gap-4 text-sm">
            <span>Total: {response.summary.total}</span>
            <span className="text-emerald-700">Pass: {response.summary.pass}</span>
            <span className="text-amber-700">Review: {response.summary.needsReview}</span>
            <span className="text-red-700">Fail: {response.summary.fail}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b text-xs uppercase text-slate-500">
                  <th className="py-2">File</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Confidence</th>
                  <th className="py-2">Main issues</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {response.results.map((row) => (
                  <tr key={row.fileName} className="border-b border-slate-100">
                    <td className="py-2 font-medium">{row.fileName}</td>
                    <td className="py-2">
                      <StatusBadge status={row.overallStatus} />
                    </td>
                    <td className="py-2">{(row.confidence * 100).toFixed(0)}%</td>
                    <td className="py-2 text-slate-600">{row.mainIssues.join("; ") || "—"}</td>
                    <td className="py-2">
                      <button
                        type="button"
                        className="text-treasury-navy underline"
                        onClick={() => setSelected(row)}
                      >
                        View details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {selected?.result ? (
        <div className="mt-8 border-t pt-6">
          <h3 className="font-semibold">Details: {selected.fileName}</h3>
          <ResultsPanel result={selected.result} loading={false} error={null} />
        </div>
      ) : null}
    </section>
  );
}
