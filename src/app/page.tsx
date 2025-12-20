"use client";

import Map from "@/components/Map";
import FacilityList from "@/components/FacilityList";
import { useState, useEffect } from "react";
import { supabase } from "@/app/lib/supabaseClient";
import type { Facility } from "@/app/lib/database.types";

export default function Home() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchFacilities() {
      try {
        const { data, error } = await supabase
          .from("facilities")
          .select("*")
          .order("name");

        if (error) throw error;

        setFacilities(data || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch facilities");
      } finally {
        setLoading(false);
      }
    }

    fetchFacilities();
  }, []);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-gray-500">Loading facilities...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-red-500">Error: {error}</div>
      </div>
    );
  }

  return (
    <div className="flex h-full">
      <aside className="w-[480px] min-w-[480px] p-4 border-r border-gray-100 bg-white overflow-y-auto">
        <FacilityList facilities={facilities} onSelect={setSelectedId} />
      </aside>

      <section className="flex-1 h-full overflow-hidden">
        <Map facilities={facilities} selectedId={selectedId} />
      </section>
    </div>
  );
}