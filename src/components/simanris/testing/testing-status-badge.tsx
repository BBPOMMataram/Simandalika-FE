"use client";

import { TESTING_STATUS_LABELS, type TestingStatus } from "../types";

export const TESTING_STATUS_STYLES: Record<TestingStatus, string> = {
  not_started: "bg-slate-100 text-slate-700",
  draft: "bg-amber-50 text-amber-800",
  waiting: "bg-[#e3eefa] text-[#004281]",
  revision: "bg-red-50 text-red-700",
  approved: "bg-green-100 text-green-800",
};

/** Status pengujian. Data berasal dari kolom status dan review_status di database. */
export function TestingStatusBadge({ status, count }: { status: TestingStatus; count?: number }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${TESTING_STATUS_STYLES[status] ?? TESTING_STATUS_STYLES.not_started}`}>
      {count !== undefined && `${count} `}
      {TESTING_STATUS_LABELS[status] ?? status}
    </span>
  );
}
