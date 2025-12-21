"use client";

import { useEffect, useRef, useState } from "react";

export type ParsedAddress = {
  street: string;
  city: string;
  state: string;
  zip: string;
  lat: number;
  lng: number;
  formatted: string;
};

type FacilityAddressInputProps = {
  onAddressSelect: (address: ParsedAddress) => void;
  initialValue?: string;
};

export default function FacilityAddressInput({
  onAddressSelect,
  initialValue = "",
}: FacilityAddressInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [inputValue, setInputValue] = useState(initialValue);

  // Check if Google Maps is loaded
  useEffect(() => {
    const checkLoaded = () => {
      if (window.google?.maps?.places) {
        setIsLoaded(true);
      } else {
        setTimeout(checkLoaded, 100);
      }
    };
    checkLoaded();
  }, []);

  // Initialize autocomplete when loaded
  useEffect(() => {
    if (!isLoaded || !inputRef.current || autocompleteRef.current) return;

    autocompleteRef.current = new google.maps.places.Autocomplete(inputRef.current, {
      componentRestrictions: { country: "us" },
      fields: ["formatted_address", "geometry", "address_components"],
      types: ["address"],
    });

    autocompleteRef.current.addListener("place_changed", () => {
      const place = autocompleteRef.current?.getPlace();
      if (!place?.geometry?.location || !place.address_components) return;

      // Parse address components
      const components = place.address_components;
      let street = "";
      let city = "";
      let state = "";
      let zip = "";

      for (const component of components) {
        const types = component.types;
        
        if (types.includes("street_number")) {
          street = component.long_name + " " + street;
        }
        if (types.includes("route")) {
          street = street + component.long_name;
        }
        if (types.includes("locality")) {
          city = component.long_name;
        }
        if (types.includes("administrative_area_level_1")) {
          state = component.short_name; // CA, NY, etc.
        }
        if (types.includes("postal_code")) {
          zip = component.long_name;
        }
      }

      const parsed: ParsedAddress = {
        street: street.trim(),
        city,
        state,
        zip,
        lat: place.geometry.location.lat(),
        lng: place.geometry.location.lng(),
        formatted: place.formatted_address || "",
      };

      setInputValue(parsed.formatted);
      onAddressSelect(parsed);
    });
  }, [isLoaded, onAddressSelect]);

  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-gray-700">
        Search Address
      </label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
          🔍
        </span>
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Start typing an address..."
          className="w-full rounded-lg border border-gray-300 pl-9 pr-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
        />
      </div>
      <p className="text-xs text-gray-500">
        Select from dropdown to auto-fill address fields and get coordinates
      </p>
    </div>
  );
}

