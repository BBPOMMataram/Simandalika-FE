"use client";

import { memo } from "react";
import { drawChart } from "./reportImages";
import type { ReportBlock } from "./reportModel";

/** Pratinjau di layar. Isinya sama dengan file unduhan, hanya pembagian halamannya yang belum terlihat. */
export const ReportPreview = memo(function ReportPreview({
  blocks,
  cover,
  activeId,
  emptyIds,
  onPick,
}: {
  blocks: ReportBlock[];
  cover: string | null;
  activeId: string | null;
  emptyIds: Set<string>;
  onPick: (id: string) => void;
}) {
  const groups: { id?: string; blocks: ReportBlock[] }[] = [];
  for (const block of blocks) {
    const last = groups[groups.length - 1];
    if (last && last.id === block.itemId) last.blocks.push(block);
    else groups.push({ id: block.itemId, blocks: [block] });
  }

  return (
    <div className="space-y-4">
      {cover && (
        <button type="button" onClick={() => onPick("cover")} className="mx-auto block w-full max-w-[420px]" aria-label="Atur cover">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cover} alt="Cover laporan" className={`w-full rounded-md border ${activeId === "cover" ? "border-[#005baa] ring-2 ring-[#005baa]/30" : "border-slate-200"}`} />
        </button>
      )}
      <div className="rounded-md border border-slate-200 bg-white px-5 py-8 text-[13px] leading-relaxed text-slate-900 sm:px-10" style={{ fontFamily: "Arial, Helvetica, sans-serif" }}>
        {groups.map((group, i) => (
          <div
            key={group.id ?? `umum-${i}`}
            id={group.id ? `pratinjau-${group.id}` : undefined}
            onClick={group.id ? () => onPick(group.id!) : undefined}
            className={group.id ? `-mx-2 cursor-pointer scroll-mt-4 rounded-md px-2 hover:bg-slate-50 ${activeId === group.id ? "bg-[#eef5fc]" : ""}` : ""}
          >
            {group.blocks.map((block, n) => (
              <Block key={n} block={block} />
            ))}
            {group.id && emptyIds.has(group.id) && <p className="pb-2 text-xs text-amber-700">Belum diisi. Klik untuk menulis bagian ini.</p>}
          </div>
        ))}
      </div>
    </div>
  );
});

function Block({ block }: { block: ReportBlock }) {
  switch (block.type) {
    case "title":
      return <p className="mb-4 border-b-2 border-[#005baa] pb-3 text-center text-sm font-bold uppercase">{block.text}</p>;
    case "h1":
      return <p className="pb-1 pt-4 text-sm font-bold">{block.text}</p>;
    case "h2":
      return <p className="pb-1 pt-3 font-bold">{block.text}</p>;
    case "p":
      return <p className="pb-2 text-justify indent-8 [overflow-wrap:anywhere]">{block.text}</p>;
    case "li": {
      const nested = block.marker !== block.marker.trimStart();
      return (
        <div className={`flex gap-2 pb-1 ${nested ? "pl-8" : "pl-2"}`}>
          <span className="w-5 shrink-0">{block.marker.trim()}</span>
          <span className="min-w-0 flex-1 text-justify [overflow-wrap:anywhere]">{block.text}</span>
        </div>
      );
    }
    case "chart":
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={drawChart(block.chart)} alt={`${block.chart.title}: ${block.chart.bars.map((b) => `${b.label} ${b.text}`).join(", ")}`} className="mx-auto my-2 w-[88%]" />
      );
    case "table":
      return (
        <div className="my-2 overflow-x-auto">
          <table className={`w-full border-collapse ${block.small ? "text-center text-[9px]" : "text-xs"}`}>
            <thead>
              <tr className="bg-[#004281] text-white">
                {block.head.map((h, i) => (
                  <th key={i} className={`border border-slate-400 font-semibold ${block.small ? "p-0.5" : "px-2 py-1 text-left"}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (
                    <td key={c} className={`border border-slate-300 align-top ${block.small ? "p-0.5" : "px-2 py-1"}`}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "break":
      return <div className="my-6 border-t border-dashed border-slate-300 pt-1 text-center text-xs text-slate-400">Halaman baru</div>;
  }
}
