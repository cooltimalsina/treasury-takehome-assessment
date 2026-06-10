"use client";

import { useCallback, useRef, useState } from "react";
import { validateUploadFile } from "@/lib/validation";

type Props = {
  file: File | null;
  onFileChange: (file: File | null) => void;
};

export function LabelUpload({ file, onFileChange }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const accept = ".png,.jpg,.jpeg,.pdf,image/png,image/jpeg,application/pdf";

  const handleFile = useCallback(
    (f: File | null) => {
      if (!f) {
        onFileChange(null);
        setError(null);
        return;
      }
      const err = validateUploadFile(f);
      if (err) {
        setError(err);
        return;
      }
      setError(null);
      onFileChange(f);
    },
    [onFileChange],
  );

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-base font-semibold text-treasury-navy">Label image</h2>
      <p className="mt-1 text-sm text-slate-500">PNG, JPG, JPEG, or PDF · Max 10MB</p>

      <div
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFile(e.dataTransfer.files?.[0] ?? null);
        }}
        onClick={() => inputRef.current?.click()}
        className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 transition ${
          dragOver ? "border-treasury-gold bg-amber-50" : "border-slate-300 bg-slate-50 hover:border-treasury-navy"
        }`}
      >
        <p className="text-sm font-medium text-slate-700">Drag and drop label artwork here</p>
        <p className="mt-1 text-xs text-slate-500">or click to browse</p>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
        />
      </div>

      {file ? (
        <div className="mt-4 flex items-center justify-between rounded-lg bg-slate-100 px-4 py-3 text-sm">
          <span className="truncate font-medium">{file.name}</span>
          <button type="button" className="text-red-600 hover:underline" onClick={() => handleFile(null)}>
            Remove
          </button>
        </div>
      ) : null}

      {error ? (
        <p className="mt-3 text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
