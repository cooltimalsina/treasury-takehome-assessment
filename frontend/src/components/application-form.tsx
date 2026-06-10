"use client";

import type { ApplicationFormData, BeverageType } from "@/types/api";

const BEVERAGE_TYPES: BeverageType[] = ["Beer", "Wine", "Distilled Spirits", "Other"];

const DEFAULT: ApplicationFormData = {
  brandName: "OLD TOM DISTILLERY",
  classType: "Kentucky Straight Bourbon Whiskey",
  alcoholContent: "45% Alc./Vol.",
  netContents: "750 mL",
  bottlerProducer: "Old Tom Distillery, Louisville, KY 40202",
  countryOfOrigin: "United States",
  beverageType: "Distilled Spirits",
};

type Props = {
  value: ApplicationFormData;
  onChange: (value: ApplicationFormData) => void;
};

export function ApplicationForm({ value, onChange }: Props) {
  const set = <K extends keyof ApplicationFormData>(key: K, v: ApplicationFormData[K]) =>
    onChange({ ...value, [key]: v });

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-base font-semibold text-treasury-navy">Application data</h2>
      <p className="mt-1 text-sm text-slate-500">Values submitted on the COLA-style application form.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Brand Name" value={value.brandName} onChange={(v) => set("brandName", v)} />
        <Field label="Class / Type" value={value.classType} onChange={(v) => set("classType", v)} />
        <Field label="Alcohol Content / ABV" value={value.alcoholContent} onChange={(v) => set("alcoholContent", v)} />
        <Field label="Net Contents" value={value.netContents} onChange={(v) => set("netContents", v)} />
        <Field
          label="Bottler / Producer"
          value={value.bottlerProducer}
          onChange={(v) => set("bottlerProducer", v)}
          className="sm:col-span-2"
        />
        <Field label="Country of Origin" value={value.countryOfOrigin} onChange={(v) => set("countryOfOrigin", v)} />
        <label className="block text-sm">
          <span className="font-medium text-slate-700">Beverage Type</span>
          <select
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            value={value.beverageType}
            onChange={(e) => set("beverageType", e.target.value as BeverageType)}
          >
            {BEVERAGE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
      </div>
      <button
        type="button"
        className="mt-4 text-sm text-treasury-navy underline"
        onClick={() => onChange(DEFAULT)}
      >
        Reset to sample data
      </button>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  return (
    <label className={`block text-sm ${className}`}>
      <span className="font-medium text-slate-700">{label}</span>
      <input
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export { DEFAULT as defaultApplicationData };
