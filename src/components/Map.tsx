"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { GoogleMap, LoadScript, Marker, InfoWindow } from "@react-google-maps/api";
import type { FacilityWithServices } from "@/app/lib/database.types";

// Default to California view
const CALIFORNIA_CENTER = { lat: 36.7783, lng: -119.4179 };
const CALIFORNIA_ZOOM = 6;

// Libraries to load
const LIBRARIES: ("places")[] = ["places"];

// Map styles to hide city/locality labels
const MAP_STYLES: google.maps.MapTypeStyle[] = [
  {
    featureType: "administrative.locality",
    elementType: "labels",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "administrative.neighborhood",
    elementType: "labels",
    stylers: [{ visibility: "off" }],
  },
];

export default function Map({
  facilities,
  selectedId,
}: {
  facilities: FacilityWithServices[];
  selectedId?: string | null;
}) {
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const mapRef = useRef<google.maps.Map | null>(null);
  const prevFacilityIdsRef = useRef<string>("");
  const prevSelectedIdRef = useRef<string | null>(null);

  // Filter facilities that have valid coordinates
  const mappableFacilities = facilities.filter(f => f.lat != null && f.lng != null);
  
  // Create a stable key to track actual changes (not just array reference)
  const facilityIdsKey = mappableFacilities.map(f => f.id).sort().join(",");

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
    if (!mapRef.current || !scriptLoaded) return;
    
    // If a specific facility is selected, let the other effect handle it
    if (selectedId) return;
    
    // Check if facilities actually changed (not just re-render)
    if (facilityIdsKey === prevFacilityIdsRef.current) return;
    prevFacilityIdsRef.current = facilityIdsKey;
    
    // If no facilities, just clear pins but keep map position (Option A)
    if (mappableFacilities.length === 0) {
      return;
    }

    // If we have facilities, calculate center and zoom, then set instantly
    smoothTransition(() => {
      if (!mapRef.current) return;
      
      // Calculate bounds
      const bounds = new google.maps.LatLngBounds();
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
  }, [facilityIdsKey, mappableFacilities, selectedId, scriptLoaded, smoothTransition]);

  // Center on selected facility - CLOSE UP zoom
  useEffect(() => {
    if (!mapRef.current || !scriptLoaded) return;
    
    // Skip if same facility is already selected (or both null)
    if (selectedId === prevSelectedIdRef.current) return;
    prevSelectedIdRef.current = selectedId;
    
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
  }, [selectedId, mappableFacilities, scriptLoaded, smoothTransition]);

  const handleLoad = (map: google.maps.Map) => {
    mapRef.current = map;
  };

  const [openInfo, setOpenInfo] = useState<string | null>(null);

  return (
    <LoadScript
      googleMapsApiKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!}
      libraries={LIBRARIES}
      onLoad={() => setScriptLoaded(true)}
    >
      {scriptLoaded && (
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
      )}
    </LoadScript>
  );
}
