"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { GoogleMap, Marker, InfoWindow } from "@react-google-maps/api";
import type { FacilityWithServices } from "@/app/lib/database.types";
import { useGoogleMaps } from "./GoogleMapsProvider";

// Default to California view
const CALIFORNIA_CENTER = { lat: 36.7783, lng: -119.4179 };
const CALIFORNIA_ZOOM = 6;

export default function Map({
  facilities,
  selectedId,
  patientLocation,
}: {
  facilities: FacilityWithServices[];
  selectedId?: string | null;
  patientLocation?: { lat: number; lng: number } | null;
}) {
  const { isLoaded } = useGoogleMaps();
  const [isTransitioning, setIsTransitioning] = useState(false);
  const mapRef = useRef<google.maps.Map | null>(null);
  const prevFacilityIdsRef = useRef<string>("");
  const prevSelectedIdRef = useRef<string | null>(null);
  const hadFacilitiesRef = useRef<boolean>(false);
  const prevPatientLocationRef = useRef<string | null>(null);

  // Filter facilities that have valid coordinates
  const mappableFacilities = facilities.filter(f => f.lat != null && f.lng != null);
  
  // Create a stable key to track actual changes (not just array reference)
  const facilityIdsKey = mappableFacilities.map(f => f.id).sort().join(",");
  
  // Create stable key for patient location
  const patientLocationKey = patientLocation ? `${patientLocation.lat},${patientLocation.lng}` : "";

  // Start with California view
  const [center] = useState<{ lat: number; lng: number }>(CALIFORNIA_CENTER);
  const [zoom] = useState(CALIFORNIA_ZOOM);

  // Helper to do a smooth transition with white flash
  const smoothTransition = useCallback((action: () => void) => {
    setIsTransitioning(true);
    // Wait for white overlay to cover map
    setTimeout(() => {
      action();
      // Map repositioned, fade white overlay away
      setTimeout(() => {
        setIsTransitioning(false);
      }, 30);
    }, 150);
  }, []);

  // Fit bounds when facilities ACTUALLY change (search results) - CITY LEVEL zoom
  useEffect(() => {
    if (!mapRef.current || !isLoaded) return;
    
    // If a specific facility is selected, track that we have facilities and let the other effect handle zoom
    if (selectedId) {
      hadFacilitiesRef.current = true;
      return;
    }
    
    // If no facilities and we previously had some (or selectedId was set), reset to California
    if (mappableFacilities.length === 0) {
      if (hadFacilitiesRef.current || prevFacilityIdsRef.current !== "") {
        smoothTransition(() => {
          if (!mapRef.current) return;
          mapRef.current.setCenter(CALIFORNIA_CENTER);
          mapRef.current.setZoom(CALIFORNIA_ZOOM);
        });
        hadFacilitiesRef.current = false;
        prevFacilityIdsRef.current = "";
      }
      return;
    }
    
    // Check if facilities actually changed (not just re-render)
    if (facilityIdsKey === prevFacilityIdsRef.current) return;
    prevFacilityIdsRef.current = facilityIdsKey;
    hadFacilitiesRef.current = true;

    // If we have facilities, calculate center and zoom, then set instantly
    smoothTransition(() => {
      if (!mapRef.current) return;
      
      // Calculate bounds - include patient location if set
      const bounds = new google.maps.LatLngBounds();
      
      // Add patient location to bounds first (so it's always visible)
      if (patientLocation) {
        bounds.extend(patientLocation);
      }
      
      mappableFacilities.forEach(f => {
        bounds.extend({ lat: f.lat!, lng: f.lng! });
      });
      
      // Calculate center
      const center = bounds.getCenter();
      
      // Calculate appropriate zoom (rough approximation)
      const ne = bounds.getNorthEast();
      const sw = bounds.getSouthWest();
      const latDiff = Math.abs(ne.lat() - sw.lat());
      const lngDiff = Math.abs(ne.lng() - sw.lng());
      const maxDiff = Math.max(latDiff, lngDiff);
      
      // Approximate zoom based on span (rough heuristic)
      let zoom = 11; // city level default
      if (maxDiff > 5) zoom = 6;
      else if (maxDiff > 2) zoom = 7;
      else if (maxDiff > 1) zoom = 8;
      else if (maxDiff > 0.5) zoom = 9;
      else if (maxDiff > 0.2) zoom = 10;
      else zoom = 11;
      
      // Set instantly (no animation)
      mapRef.current.setCenter(center);
      mapRef.current.setZoom(zoom);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facilityIdsKey, mappableFacilities, selectedId, isLoaded, smoothTransition, patientLocationKey]);

  // Center on selected facility - CLOSE UP zoom
  useEffect(() => {
    if (!mapRef.current || !isLoaded) return;
    
    // Skip if same facility is already selected (or both null)
    if (selectedId === prevSelectedIdRef.current) return;
    prevSelectedIdRef.current = selectedId ?? null;
    
    // If no selection, don't do anything (let the other effect handle reset)
    if (!selectedId) return;
    
    const f = mappableFacilities.find((x) => x.id === selectedId);
    if (!f || f.lat == null || f.lng == null) return;
    
    smoothTransition(() => {
      if (!mapRef.current) return;
      
      // Set center and zoom instantly (no animation)
      mapRef.current.setCenter({ lat: f.lat!, lng: f.lng! });
      mapRef.current.setZoom(14); // Close-up zoom for selected facility
    });
  }, [selectedId, mappableFacilities, isLoaded, smoothTransition]);

  // Center on patient location when it changes
  useEffect(() => {
    if (!mapRef.current || !isLoaded) return;
    
    const patientKey = patientLocation ? `${patientLocation.lat},${patientLocation.lng}` : null;
    
    // Skip if same location
    if (patientKey === prevPatientLocationRef.current) return;
    prevPatientLocationRef.current = patientKey;
    
    // If patient location is set and no facility is selected, center on patient
    if (patientLocation && !selectedId) {
      hadFacilitiesRef.current = true;
      smoothTransition(() => {
        if (!mapRef.current) return;
        mapRef.current.setCenter(patientLocation);
        mapRef.current.setZoom(8); // Regional zoom for patient location
      });
    }
  }, [patientLocation, selectedId, isLoaded, smoothTransition]);

  const handleLoad = (map: google.maps.Map) => {
    mapRef.current = map;
  };

  const [openInfo, setOpenInfo] = useState<string | null>(null);

  if (!isLoaded) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gray-100">
        <div className="text-gray-500">Loading map...</div>
      </div>
    );
  }

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      {/* White overlay for transitions */}
      <div 
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: "white",
          opacity: isTransitioning ? 1 : 0,
          transition: "opacity 150ms ease-out",
          pointerEvents: "none",
          zIndex: 10,
        }}
      />
      <GoogleMap
        mapContainerStyle={{ 
          width: "100%", 
          height: "100%",
        }}
        center={center}
        zoom={zoom}
        onLoad={handleLoad}
      >
        {/* Patient location marker (blue) */}
        {patientLocation && (
          <Marker
            key="patient-location"
            position={patientLocation}
            icon={{
              url: "http://maps.google.com/mapfiles/ms/icons/blue-dot.png",
            }}
            title="Patient Location"
          />
        )}
        
        {/* Facility markers (red) */}
        {mappableFacilities.map((f) => (
          <Marker
            key={f.id}
            position={{ lat: f.lat!, lng: f.lng! }}
            onClick={() => setOpenInfo(f.id)}
          >
            {openInfo === f.id && (
              <InfoWindow onCloseClick={() => setOpenInfo(null)}>
                <div className="text-sm">
                  <div className="font-medium">{f.name}</div>
                  {f.organization && <div className="text-gray-500">{f.organization}</div>}
                  {f.address && <div>{f.address}, {f.city} {f.state} {f.zip}</div>}
                  {f.general_phone && <div>Phone: {f.general_phone}</div>}
                  {f.general_fax && <div>Fax: {f.general_fax}</div>}
                </div>
              </InfoWindow>
            )}
          </Marker>
        ))}
      </GoogleMap>
    </div>
  );
}
