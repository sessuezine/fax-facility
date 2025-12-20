"use client";

import { useMemo, useState } from "react";
import type { Facility } from "@/app/lib/database.types";

export default function FacilityList({
  facilities,
  onSelect,
}: {
  facilities: Facility[];
  onSelect?: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    if (!q) return facilities;
    return facilities.filter((f) =>
      [f.name, f.organization, f.address, f.city, f.general_phone, f.general_fax].some((v) =>
        (v || "").toLowerCase().includes(q)
      )
    );
  }, [facilities, query]);

  return (
    <div className="h-full flex flex-col">
      {/* Sticky header */}
      <div className="sticky top-0 z-10 bg-white pb-4">
        <h1 className="text-xl font-semibold mb-2">Find a Facility</h1>
        <div className="flex gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, city, phone, fax…"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-transparent focus:ring-2 focus:ring-blue-600"
          />
          <button
            className="rounded-lg border border-gray-200 px-3 py-2 hover:bg-gray-50"
            onClick={() => setQuery("")}
          >
            Clear
          </button>
        </div>
        <div className="mt-3 border-b border-gray-100" />
      </div>

      {/* List */}
      <ul className="mt-4 space-y-3">
        {filtered.map((f) => {
          const active = activeId === f.id;
          return (
            <li key={f.id}>
              <button
                onClick={() => {
                  setActiveId(f.id);
                  onSelect?.(f.id);
                }}
                className={[
                  "group w-full text-left rounded-xl bg-white p-4 transition-shadow",
                  "shadow-sm ring-1 ring-gray-100 hover:shadow-md hover:ring-gray-200",
                  active ? "ring-2 ring-blue-600 shadow-md" : "",
                  "focus:outline-none focus:ring-2 focus:ring-blue-600",
                ].join(" ")}
                aria-pressed={active}
              >
                <div className="font-medium leading-tight">{f.name}</div>
                {f.organization && (
                  <div className="text-xs text-blue-600 mt-0.5">{f.organization}</div>
                )}
                <div className="mt-1 text-sm text-gray-600">
                  {[f.address, f.city, f.state, f.zip].filter(Boolean).join(", ")}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-lg bg-gray-50 px-3 py-2">
                    <div className="text-gray-500">Fax</div>
                    <div className="font-medium">{f.general_fax || "—"}</div>
                  </div>
                  <div className="rounded-lg bg-gray-50 px-3 py-2">
                    <div className="text-gray-500">Phone</div>
                    <div className="font-medium">{f.general_phone || "—"}</div>
                  </div>
                </div>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="h-6" />
    </div>
  );
}
