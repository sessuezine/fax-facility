"use client";

import { useState } from "react";

export default function SearchBar({ onSearch }: { onSearch: (term: string) => void }) {
  const [term, setTerm] = useState("");

  return (
    <div className="flex items-center gap-2 mb-4">
      <input
        type="text"
        placeholder="Find a Facility"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        className="w-full border rounded px-3 py-2"
      />
      <button
        onClick={() => onSearch(term)}
        className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
      >
        Filter
      </button>
    </div>
  );
}
