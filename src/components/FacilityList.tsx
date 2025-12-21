"use client";

import { useState } from "react";
import type { FacilityWithDistance } from "@/app/page";
import FacilityCard from "./FacilityCard";
import AddressAutocomplete from "./AddressAutocomplete";

export default function FacilityList({
  facilities,
  allFacilities,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onClearSearch,
  patientAddress,
  onPatientAddressChange,
  onPatientLocationSelect,
  onClearPatientAddress,
  onSelect,
  patientLocation,
}: {
  facilities: FacilityWithDistance[]; // Already filtered and sorted
  allFacilities: FacilityWithDistance[]; // All facilities for lookup
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onSearchSubmit: () => void;
  onClearSearch: () => void;
  patientAddress: string;
  onPatientAddressChange: (address: string) => void;
  onPatientLocationSelect: (location: { address: string; lat: number; lng: number }) => void;
  onClearPatientAddress: () => void;
  onSelect?: (id: string) => void;
  patientLocation?: { lat: number; lng: number } | null;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Get the expanded facility from all facilities (in case it's filtered out)
  const expandedFacility = expandedId ? allFacilities.find(f => f.id === expandedId) : null;

  // Handle closing the expanded view
  const handleClose = () => {
    setExpandedId(null);
  };

  return (
    <div className="h-full flex flex-col">
      {/* Show header only when not in focus mode */}
      {!expandedId && (
        <div className="sticky -top-4 -mx-4 px-4 pt-4 z-10 bg-white pb-4">
          <h1 className="text-xl font-semibold mb-3">Find a Facility</h1>
          
          {/* Patient Address Input */}
          <div className="mb-3">
            <AddressAutocomplete
              value={patientAddress}
              onChange={onPatientAddressChange}
              onSelect={onPatientLocationSelect}
              onClear={onClearPatientAddress}
              placeholder="Patient address for distance..."
            />
          </div>
          
          {/* Service/Facility Search */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                🔍
              </span>
              <input
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    onSearchSubmit();
                  }
                }}
                placeholder="Filter by name, service, city…"
                className="w-full rounded-lg border border-gray-200 pl-9 pr-3 py-2 outline-none focus:border-transparent focus:ring-2 focus:ring-blue-600 text-sm"
              />
            </div>
            <button
              className="rounded-lg border border-gray-200 px-3 py-2 hover:bg-gray-50 text-sm"
              onClick={onClearSearch}
            >
              Clear
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-1">Enter address to sort by distance • Filter to narrow results</p>
          <div className="mt-3 border-b border-gray-100" />
        </div>
      )}

      {/* Focus Mode: Show only the expanded card */}
      {expandedFacility ? (
        <div className="mt-2">
          <FacilityCard
            facility={expandedFacility}
            isActive={true}
            isExpanded={true}
            onSelect={() => {
              setActiveId(expandedFacility.id);
              onSelect?.(expandedFacility.id);
            }}
            onToggleExpand={handleClose}
            onClose={handleClose}
            showBackButton={true}
            onSelectRelated={(id) => {
              setExpandedId(id);
              setActiveId(id);
              onSelect?.(id);
            }}
            patientLocation={patientLocation}
          />
        </div>
      ) : (
        /* List Mode: Show all cards */
        <>
          <ul className="mt-4 space-y-3">
            {facilities.map((f) => (
              <li key={f.id}>
                <FacilityCard
                  facility={f}
                  isActive={activeId === f.id}
                  isExpanded={false}
                  onSelect={() => {
                    setActiveId(f.id);
                    onSelect?.(f.id);
                  }}
                  onToggleExpand={() => {
                    setExpandedId(f.id);
                  }}
                  patientLocation={patientLocation}
                />
              </li>
            ))}
          </ul>

          {facilities.length === 0 && searchQuery && (
            <div className="text-center text-gray-500 py-8">
              No facilities found matching &ldquo;{searchQuery}&rdquo;
            </div>
          )}
        </>
      )}

      <div className="h-6" />
    </div>
  );
}
