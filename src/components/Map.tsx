"use client";

import { useEffect, useRef, useState } from "react";
import { GoogleMap, LoadScript, Marker, InfoWindow } from "@react-google-maps/api";
import type { Facility } from "@/app/lib/database.types";

export default function Map({
  facilities,
  selectedId,
}: {
  facilities: Facility[];
  selectedId?: string | null;
}) {
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const mapRef = useRef<google.maps.Map | null>(null);

  // Filter facilities that have valid coordinates
  const mappableFacilities = facilities.filter(f => f.lat != null && f.lng != null);

  // restore center/zoom from session
  const defaultCenter =
    mappableFacilities[0] ? { lat: mappableFacilities[0].lat!, lng: mappableFacilities[0].lng! } : { lat: 37.7749, lng: -122.4194 };
  const [center, setCenter] = useState<{ lat: number; lng: number }>(defaultCenter);
  const [zoom, setZoom] = useState(10);

  useEffect(() => {
    const savedCenter = sessionStorage.getItem("mapCenter");
    const savedZoom = sessionStorage.getItem("mapZoom");
    if (savedCenter) setCenter(JSON.parse(savedCenter));
    if (savedZoom) setZoom(Number(savedZoom));
  }, []);

  // center when a card is selected
  useEffect(() => {
    if (!selectedId || !mapRef.current) return;
    const f = mappableFacilities.find((x) => x.id === selectedId);
    if (!f || f.lat == null || f.lng == null) return;
    mapRef.current.panTo({ lat: f.lat, lng: f.lng });
    mapRef.current.setZoom(13);
  }, [selectedId, mappableFacilities]);

  const handleLoad = (map: google.maps.Map) => {
    mapRef.current = map;
  };

  const handleIdle = () => {
    if (!mapRef.current) return;
    const c = mapRef.current.getCenter();
    if (c) {
      sessionStorage.setItem("mapCenter", JSON.stringify({ lat: c.lat(), lng: c.lng() }));
    }
    sessionStorage.setItem("mapZoom", String(mapRef.current.getZoom() ?? 10));
  };

  const [openInfo, setOpenInfo] = useState<string | null>(null);

  return (
    <LoadScript
      googleMapsApiKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!}
      onLoad={() => setScriptLoaded(true)}
    >
      {scriptLoaded && (
        <GoogleMap
          mapContainerStyle={{ width: "100%", height: "100vh" }}
          center={center}
          zoom={zoom}
          onLoad={handleLoad}
          onIdle={handleIdle}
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
      )}
    </LoadScript>
  );
}
