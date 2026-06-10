import type { FieldStatus, OverallStatus } from "@/types/api";

const STYLES: Record<OverallStatus | FieldStatus, string> = {
  PASS: "bg-emerald-100 text-emerald-800 border-emerald-200",
  NEEDS_REVIEW: "bg-amber-100 text-amber-900 border-amber-200",
  FAIL: "bg-red-100 text-red-800 border-red-200",
};

export function StatusBadge({ status }: { status: OverallStatus | FieldStatus }) {
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STYLES[status]}`}>
      {status.replace("_", " ")}
    </span>
  );
}
