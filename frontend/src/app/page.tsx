"use client";

import { useState } from "react";
import { ApplicationForm, defaultApplicationData } from "@/components/application-form";
import { BatchUploadPanel } from "@/components/batch-upload";
import { LabelUpload } from "@/components/label-upload";
import { ResultsPanel } from "@/components/results-panel";
import { analyzeLabel } from "@/lib/api";
import type { AnalysisResult, ApplicationFormData } from "@/types/api";

export default function HomePage() {
  const [application, setApplication] = useState<ApplicationFormData>(defaultApplicationData);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"single" | "batch">("single");

  const onAnalyze = async () => {
    if (!file) {
      setError("Please select a label image first.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await analyzeLabel(application, file);
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold text-treasury-navy">Label verification</h2>
        <p className="mt-2 max-w-2xl text-slate-600">
          Compare alcohol label artwork against submitted application data. Designed for compliance agents — clear
          pass, fail, and needs-review outcomes in seconds.
        </p>
      </div>

      <div className="flex gap-2 border-b border-slate-200">
        <TabButton active={tab === "single"} onClick={() => setTab("single")}>
          Single label
        </TabButton>
        <TabButton active={tab === "batch"} onClick={() => setTab("batch")}>
          Batch upload
        </TabButton>
      </div>

      <ApplicationForm value={application} onChange={setApplication} />

      {tab === "single" ? (
        <>
          <LabelUpload file={file} onFileChange={setFile} />
          <button
            type="button"
            onClick={onAnalyze}
            disabled={loading || !file}
            className="w-full rounded-xl bg-treasury-gold px-6 py-4 text-lg font-bold text-treasury-navy shadow-sm transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {loading ? "Analyzing label…" : "Analyze Label"}
          </button>
          <ResultsPanel result={result} loading={loading} error={error} />
        </>
      ) : (
        <BatchUploadPanel application={application} />
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`border-b-2 px-4 py-2 text-sm font-semibold ${
        active ? "border-treasury-navy text-treasury-navy" : "border-transparent text-slate-500"
      }`}
    >
      {children}
    </button>
  );
}
