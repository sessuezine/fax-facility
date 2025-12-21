"use client";

import { createContext, useContext, ReactNode, useMemo } from "react";
import { useJsApiLoader } from "@react-google-maps/api";

// Stable reference - must not change between renders
const LIBRARIES: ("places")[] = ["places"] as const;

type GoogleMapsContextType = {
  isLoaded: boolean;
};

const GoogleMapsContext = createContext<GoogleMapsContextType>({ isLoaded: false });

export function useGoogleMaps() {
  return useContext(GoogleMapsContext);
}

export function GoogleMapsProvider({ children }: { children: ReactNode }) {
  // Memoize the loader options to ensure stable reference
  const loaderOptions = useMemo(() => ({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!,
    libraries: LIBRARIES,
  }), []);

  const { isLoaded } = useJsApiLoader(loaderOptions);

  return (
    <GoogleMapsContext.Provider value={{ isLoaded }}>
      {children}
    </GoogleMapsContext.Provider>
  );
}

