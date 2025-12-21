"use client";

import Map from "@/components/Map";
import FacilityList from "@/components/FacilityList";
import { GoogleMapsProvider } from "@/components/GoogleMapsProvider";
import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/app/lib/supabaseClient";
import { calculateDistance } from "@/app/lib/utils";
import type { FacilityWithServices } from "@/app/lib/database.types";

// Extended facility type with distance
export type FacilityWithDistance = FacilityWithServices & {
  distance?: number; // in miles
};

export default function Home() {
  const [facilities, setFacilities] = useState<FacilityWithServices[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [committedSearch, setCommittedSearch] = useState(""); // Only updates on Enter
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Patient location state
  const [patientAddress, setPatientAddress] = useState("");
  const [patientLocation, setPatientLocation] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    async function fetchFacilities() {
      try {
        const { data, error } = await supabase
          .from("facilities")
          .select(`
            *,
            facility_services (
              notes,
              service_type:service_types (
                id,
                name,
                code,
                category
              )
            )
          `)
          .order("name");

        if (error) throw error;

        // Transform the data to flatten services with notes
        const facilitiesWithServices = (data || []).map((f: any) => ({
          ...f,
          services: f.facility_services?.map((fs: { notes: string | null; service_type: { id: string; name: string; code: string; category: string } }) => ({
            ...fs.service_type,
            notes: fs.notes,
          })) || [],
        }));

        setFacilities(facilitiesWithServices);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch facilities");
      } finally {
        setLoading(false);
      }
    }

    fetchFacilities();
  }, []);

  // Calculate distances and add to facilities
  const facilitiesWithDistance = useMemo((): FacilityWithDistance[] => {
    if (!patientLocation) return facilities;
    
    return facilities.map((f) => {
      if (f.lat == null || f.lng == null) {
        return { ...f, distance: undefined };
      }
      const distance = calculateDistance(
        patientLocation.lat,
        patientLocation.lng,
        f.lat,
        f.lng
      );
      return { ...f, distance };
    });
  }, [facilities, patientLocation]);

  // Filter facilities based on search query (for list - updates as you type)
  const filteredFacilities = useMemo((): FacilityWithDistance[] => {
    let result = facilitiesWithDistance;
    
    // Apply text filter - split into words and match ALL words
    const q = searchQuery.toLowerCase().trim();
    if (q) {
      const searchWords = q.split(/\s+/).filter(w => w.length > 0);
      
      result = result.filter((f) => {
        // Build searchable text from all fields
        const basicText = [f.name, f.organization, f.address, f.city, f.general_phone, f.general_fax]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        
        const serviceText = f.services
          ?.map((s) => `${s.name} ${s.code}`)
          .join(" ")
          .toLowerCase() || "";
        
        const allText = `${basicText} ${serviceText}`;
        
        // All search words must be found somewhere in the text
        return searchWords.every((word) => allText.includes(word));
      });
    }
    
    // Sort by distance if patient location is set
    if (patientLocation) {
      result = [...result].sort((a, b) => {
        if (a.distance == null) return 1;
        if (b.distance == null) return -1;
        return a.distance - b.distance;
      });
    }
    
    return result;
  }, [facilitiesWithDistance, searchQuery, patientLocation]);

  // Filter based on committed search (for map - only updates on Enter)
  const committedFilteredFacilities = useMemo((): FacilityWithDistance[] => {
    const q = committedSearch.toLowerCase().trim();
    if (!q && !patientLocation) return [];
    
    let result = facilitiesWithDistance;
    
    // Apply text filter if search query exists - split into words and match ALL
    if (q) {
      const searchWords = q.split(/\s+/).filter(w => w.length > 0);
      
      result = result.filter((f) => {
        const basicText = [f.name, f.organization, f.address, f.city, f.general_phone, f.general_fax]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        
        const serviceText = f.services
          ?.map((s) => `${s.name} ${s.code}`)
          .join(" ")
          .toLowerCase() || "";
        
        const allText = `${basicText} ${serviceText}`;
        
        return searchWords.every((word) => allText.includes(word));
      });
    }
    
    // Sort by distance if patient location is set
    if (patientLocation) {
      result = [...result].sort((a, b) => {
        if (a.distance == null) return 1;
        if (b.distance == null) return -1;
        return a.distance - b.distance;
      });
    }
    
    return result;
  }, [facilitiesWithDistance, committedSearch, patientLocation]);

  // Handle search submit (Enter key)
  const handleSearchSubmit = () => {
    setCommittedSearch(searchQuery);
    setSelectedId(null); // Clear selection when searching
  };

  // Handle clearing search (clears everything)
  const handleClearSearch = () => {
    setSearchQuery("");
    setCommittedSearch("");
    setSelectedId(null);
    setPatientAddress("");
    setPatientLocation(null);
  };

  // Handle patient address selection
  const handlePatientLocationSelect = (location: { address: string; lat: number; lng: number }) => {
    setPatientAddress(location.address);
    setPatientLocation({ lat: location.lat, lng: location.lng });
    setSelectedId(null); // Clear facility selection so map centers on patient
  };

  // Handle clearing patient address
  const handleClearPatientAddress = () => {
    setPatientAddress("");
    setPatientLocation(null);
  };

  // Determine which facilities to show on map
  const mapFacilities = useMemo((): FacilityWithDistance[] => {
    // If a facility is selected, only show that one
    if (selectedId) {
      const selected = facilitiesWithDistance.find(f => f.id === selectedId);
      return selected ? [selected] : [];
    }
    // If search was committed (Enter pressed) or patient location is set, show results
    if (committedSearch.trim() || patientLocation) {
      return committedFilteredFacilities;
    }
    // Otherwise, show nothing (empty map)
    return [];
  }, [facilitiesWithDistance, committedFilteredFacilities, selectedId, committedSearch, patientLocation]);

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
    <GoogleMapsProvider>
      <div className="flex h-[calc(100vh-3.5rem)]">
        <aside className="w-[480px] min-w-[480px] p-4 border-r border-gray-100 bg-white overflow-y-auto">
          <FacilityList 
            facilities={filteredFacilities} 
            allFacilities={facilitiesWithDistance}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onSearchSubmit={handleSearchSubmit}
            onClearSearch={handleClearSearch}
            patientAddress={patientAddress}
            onPatientAddressChange={setPatientAddress}
            onPatientLocationSelect={handlePatientLocationSelect}
            onClearPatientAddress={handleClearPatientAddress}
            onSelect={setSelectedId} 
          />
        </aside>

        <section className="flex-1 h-full overflow-hidden">
          <Map facilities={mapFacilities} selectedId={selectedId} patientLocation={patientLocation} />
        </section>
      </div>
    </GoogleMapsProvider>
  );
}