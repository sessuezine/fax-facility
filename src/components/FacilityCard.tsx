"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/app/lib/supabaseClient";
import { formatDistance } from "@/app/lib/utils";
import { getDrivingRoute, type DrivingRoute } from "@/app/lib/directions";
import type { FacilityDepartmentWithType, Contact } from "@/app/lib/database.types";
import type { FacilityWithDistance } from "@/app/page";

// Service code to display abbreviation mapping
const SERVICE_ABBREVIATIONS: Record<string, string> = {
  us: "US",
  us_doppler: "US+D",
  ct: "CT",
  mri: "MRI",
  xray: "X-Ray",
  mammo: "Mammo",
  pet: "PET",
  lab: "Lab",
  pathology: "Path",
};

// Format verification date as "12/20/25"
function formatVerifiedDate(lastVerifiedAt: string | null): string | null {
  if (!lastVerifiedAt) return null;
  const date = new Date(lastVerifiedAt);
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const year = date.getFullYear().toString().slice(-2);
  return `${month}/${day}/${year}`;
}

type FacilityCardProps = {
  facility: FacilityWithDistance;
  isActive: boolean;
  isExpanded: boolean;
  onSelect: () => void;
  onToggleExpand: () => void;
  onClose?: () => void;
  showBackButton?: boolean;
  onSelectRelated?: (id: string) => void;
  patientLocation?: { lat: number; lng: number } | null;
};

export default function FacilityCard({
  facility,
  isActive,
  isExpanded,
  onSelect,
  onToggleExpand,
  onClose,
  showBackButton = false,
  onSelectRelated,
  patientLocation,
}: FacilityCardProps) {
  const [activeTab, setActiveTab] = useState("general");
  const [departments, setDepartments] = useState<FacilityDepartmentWithType[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [relatedFacilities, setRelatedFacilities] = useState<{ id: string; name: string; city: string | null }[]>([]);
  const [loading, setLoading] = useState(false);
  const [drivingRoute, setDrivingRoute] = useState<DrivingRoute | null>(null);
  const [loadingRoute, setLoadingRoute] = useState(false);

  // Fetch departments, contacts, and related facilities when expanded
  useEffect(() => {
    if (!isExpanded) return;

    async function fetchDetails() {
      setLoading(true);
      try {
        // Fetch departments with their types
        const { data: deptData } = await supabase
          .from("facility_departments")
          .select(`
            *,
            department_type:department_types (*)
          `)
          .eq("facility_id", facility.id)
          .order("department_type(sort_order)");

        // Fetch contacts
        const { data: contactData } = await supabase
          .from("contacts")
          .select("*")
          .eq("facility_id", facility.id);

        // Fetch related facilities (same organization)
        let relatedData: { id: string; name: string; city: string | null }[] = [];
        if (facility.organization) {
          const { data } = await supabase
            .from("facilities")
            .select("id, name, city")
            .eq("organization", facility.organization)
            .neq("id", facility.id)
            .order("city");
          relatedData = data || [];
        }

        setDepartments(deptData || []);
        setContacts(contactData || []);
        setRelatedFacilities(relatedData);
      } finally {
        setLoading(false);
      }
    }

    fetchDetails();
  }, [isExpanded, facility.id, facility.organization]);

  // Calculate driving route when expanded and patient location is available
  useEffect(() => {
    if (!isExpanded || !patientLocation || !facility.lat || !facility.lng) {
      setDrivingRoute(null);
      return;
    }

    async function calculateRoute() {
      if (!patientLocation) return;
      
      setLoadingRoute(true);
      try {
        const route = await getDrivingRoute(
          { lat: patientLocation.lat, lng: patientLocation.lng },
          { lat: facility.lat!, lng: facility.lng! }
        );
        setDrivingRoute(route);
      } catch (error) {
        console.error("Error calculating route:", error);
        setDrivingRoute(null);
      } finally {
        setLoadingRoute(false);
      }
    }

    calculateRoute();
  }, [isExpanded, patientLocation, facility.lat, facility.lng]);

  const handleCardClick = () => {
    onSelect();
    onToggleExpand();
  };

  // Get contacts for a specific department
  const getContactsForDepartment = (deptId: string) => {
    return contacts.filter((c) => c.facility_department_id === deptId);
  };

  return (
    <div
      className={[
        "rounded-xl bg-white transition-all duration-200",
        "shadow-sm ring-1 ring-gray-100",
        isActive ? "ring-2 ring-blue-600 shadow-md" : "hover:shadow-md hover:ring-gray-200",
      ].join(" ")}
    >
      {/* Back button and Edit link when in focus mode */}
      {showBackButton && isExpanded && (
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <button
            onClick={onClose}
            className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to list
          </button>
          <a
            href={`/admin/edit/${facility.id}?key=${process.env.NEXT_PUBLIC_ADMIN_KEY}`}
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Edit
          </a>
        </div>
      )}

      {/* Card Header - Always visible */}
      <div className="p-4">
        <div 
          className="cursor-pointer"
          onClick={handleCardClick}
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium leading-tight">{facility.name}</span>
                {facility.distance != null && (
                  <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-purple-100 text-purple-700">
                    {formatDistance(facility.distance)}
                  </span>
                )}
              </div>
              {facility.organization && (
                <div className="text-xs text-blue-600 mt-0.5">{facility.organization}</div>
              )}
              <div className="mt-1 text-sm text-gray-600">
                {[facility.address, facility.city, facility.state, facility.zip].filter(Boolean).join(", ").trim()}
              </div>
            </div>
            {!isExpanded && (
              <div className="ml-2 text-gray-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            )}
          </div>
        </div>

        {/* Phone/Fax row with copy buttons */}
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <CopyableBox label="Phone" text={facility.general_phone} />
          <CopyableBox label="Fax" text={facility.general_fax} />
        </div>

        {/* Service badges - hide when expanded to reduce redundancy */}
        {!isExpanded && facility.services && facility.services.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {[...facility.services]
              .sort((a, b) => {
                // Imaging first, then other categories
                if (a.category !== b.category) {
                  return a.category === "imaging" ? -1 : 1;
                }
                // Then alphabetically by name
                return a.name.localeCompare(b.name);
              })
              .map((service) => (
              <span
                key={service.id}
                className={[
                  "px-2 py-0.5 text-xs font-medium rounded",
                  service.category === "imaging"
                    ? "bg-blue-50 text-blue-700"
                    : "bg-green-50 text-green-700",
                ].join(" ")}
              >
                {SERVICE_ABBREVIATIONS[service.code] || service.code.toUpperCase()}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="border-t border-gray-100">
          {/* Tabs */}
          <div className="flex border-b border-gray-100 px-2 overflow-x-auto">
            <button
              onClick={() => setActiveTab("general")}
              className={[
                "px-3 py-2 text-sm font-medium whitespace-nowrap border-b-2 transition-colors",
                activeTab === "general"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700",
              ].join(" ")}
            >
              General
            </button>
            {departments.map((dept) => (
              <button
                key={dept.id}
                onClick={() => setActiveTab(dept.id)}
                className={[
                  "px-3 py-2 text-sm font-medium whitespace-nowrap border-b-2 transition-colors",
                  activeTab === dept.id
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700",
                ].join(" ")}
              >
                {dept.department_type?.name?.replace(" Scheduling", " Sched").replace("Medical ", "Med ") || "Dept"}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="p-4">
            {loading ? (
              <div className="text-sm text-gray-500 text-center py-4">Loading...</div>
            ) : activeTab === "general" ? (
              <GeneralTab 
                facility={facility} 
                relatedFacilities={relatedFacilities} 
                onSelectRelated={onSelectRelated}
                drivingRoute={drivingRoute}
                loadingRoute={loadingRoute}
              />
            ) : (
              <DepartmentTab
                department={departments.find((d) => d.id === activeTab)!}
                contacts={getContactsForDepartment(activeTab)}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// General Tab Component
function GeneralTab({ 
  facility, 
  relatedFacilities,
  onSelectRelated,
  drivingRoute,
  loadingRoute,
}: { 
  facility: FacilityWithDistance;
  relatedFacilities: { id: string; name: string; city: string | null }[];
  onSelectRelated?: (id: string) => void;
  drivingRoute: DrivingRoute | null;
  loadingRoute: boolean;
}) {
  return (
    <div className="space-y-3 text-sm">
      {facility.organization && (
        <div>
          <div className="text-gray-500 text-xs">Organization</div>
          <div className="font-medium">{facility.organization}</div>
        </div>
      )}
      
      <div>
        <div className="text-gray-500 text-xs">Address</div>
        <div className="font-medium">
          {facility.address}<br />
          {facility.city}, {facility.state} {facility.zip}
        </div>
      </div>

      {/* Distance Information */}
      {facility.distance != null && (
        <div>
          <div className="text-gray-500 text-xs">Distance</div>
          <div className="font-medium">
            <span className="text-purple-600">{formatDistance(facility.distance)}</span>
            <span className="text-gray-400 text-xs ml-2">(straight-line)</span>
          </div>
        </div>
      )}

      {/* Driving Route Information */}
      {loadingRoute ? (
        <div>
          <div className="text-gray-500 text-xs">Driving Route</div>
          <div className="text-gray-400 text-xs">Calculating...</div>
        </div>
      ) : drivingRoute ? (
        <div>
          <div className="text-gray-500 text-xs">Driving Route</div>
          <div className="font-medium text-green-600">
            {drivingRoute.distance} • {drivingRoute.duration}
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="text-gray-500 text-xs">General Phone</div>
          <CopyableText text={facility.general_phone} />
        </div>
        <div>
          <div className="text-gray-500 text-xs">General Fax</div>
          <CopyableText text={facility.general_fax} />
        </div>
      </div>

      {facility.website && (
        <div>
          <div className="text-gray-500 text-xs">Website</div>
          <a
            href={facility.website}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:text-blue-800 hover:underline font-medium"
          >
            {facility.website.replace(/^https?:\/\//, '')}
          </a>
        </div>
      )}

      {facility.hours && (
        <div>
          <div className="text-gray-500 text-xs mb-1">Hours</div>
          <HoursDisplay hours={facility.hours} />
        </div>
      )}

      {facility.services && facility.services.length > 0 && (
        <div>
          <div className="text-gray-500 text-xs mb-1">Services Offered</div>
          <div className="flex flex-wrap gap-1.5">
            {[...facility.services]
              .sort((a, b) => {
                if (a.category !== b.category) {
                  return a.category === "imaging" ? -1 : 1;
                }
                return a.name.localeCompare(b.name);
              })
              .map((service) => (
              <span
                key={service.id}
                className={[
                  "px-2 py-0.5 text-xs font-medium rounded",
                  service.category === "imaging"
                    ? "bg-blue-50 text-blue-700"
                    : "bg-green-50 text-green-700",
                ].join(" ")}
              >
                {service.name}{service.notes ? "*" : ""}
              </span>
            ))}
          </div>
          {/* Show notes separately at bottom */}
          {facility.services.some(s => s.notes) && (
            <div className="mt-2 space-y-1">
              {facility.services.filter(s => s.notes).map((service) => (
                <div key={service.id} className="text-xs text-amber-700">
                  *{service.name}: {service.notes}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {facility.notes && (
        <div>
          <div className="text-gray-500 text-xs">Notes</div>
          <div className="text-gray-700">{facility.notes}</div>
        </div>
      )}

      {/* Related Facilities */}
      {relatedFacilities.length > 0 && (
        <div>
          <div className="text-gray-500 text-xs mb-1">
            Other {facility.organization} Locations
          </div>
          <div className="space-y-1">
            {relatedFacilities.map((related) => (
              <button 
                key={related.id}
                onClick={() => onSelectRelated?.(related.id)}
                className="text-sm text-blue-600 hover:text-blue-800 cursor-pointer block text-left"
              >
                {related.name}
                {related.city && (
                  <span className="text-gray-500 text-xs ml-1">({related.city})</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Last Verified */}
      {facility.last_verified_at && (
        <div className="pt-2 border-t border-gray-100">
          <span className="text-gray-400 text-xs">
            Last verified {formatVerifiedDate(facility.last_verified_at)}
          </span>
        </div>
      )}
    </div>
  );
}

// Department Tab Component
function DepartmentTab({
  department,
  contacts,
}: {
  department: FacilityDepartmentWithType;
  contacts: Contact[];
}) {
  if (!department) return null;

  return (
    <div className="space-y-3 text-sm">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="text-gray-500 text-xs">Phone</div>
          <CopyableText text={department.phone} />
        </div>
        <div>
          <div className="text-gray-500 text-xs">Fax</div>
          <CopyableText text={department.fax} />
        </div>
      </div>

      {department.hours && (
        <div>
          <div className="text-gray-500 text-xs">Hours</div>
          <div className="font-medium">{formatHoursSimple(department.hours)}</div>
        </div>
      )}

      {department.notes && (
        <div>
          <div className="text-gray-500 text-xs">Notes</div>
          <div className="text-gray-700">{department.notes}</div>
        </div>
      )}

      {contacts.length > 0 && (
        <div>
          <div className="text-gray-500 text-xs mb-2">Contacts</div>
          <div className="space-y-2">
            {contacts.map((contact) => (
              <div key={contact.id} className="bg-gray-50 rounded-lg p-3">
                <div className="font-medium">{contact.name}</div>
                {contact.role && (
                  <div className="text-xs text-gray-500">{contact.role}</div>
                )}
                {contact.phone && (
                  <div className="text-sm mt-1">📞 {contact.phone}</div>
                )}
                {contact.email && (
                  <div className="text-sm">✉️ {contact.email}</div>
                )}
                {contact.notes && (
                  <div className="text-xs text-gray-600 mt-1 italic">&ldquo;{contact.notes}&rdquo;</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Copyable box component for collapsed view
function CopyableBox({ label, text }: { label: string; text: string | null }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div 
      className={[
        "rounded-lg bg-gray-50 pl-4 pr-3 py-2 flex items-center justify-between",
        text ? "cursor-pointer hover:bg-gray-100 transition-colors" : "",
      ].join(" ")}
      onClick={handleCopy}
      title={text ? "Click to copy" : undefined}
    >
      <div>
        <div className="text-gray-500 text-xs">{label}</div>
        <div className="font-medium">{text || "—"}</div>
      </div>
      {text && (
        <div className="text-gray-400 ml-2">
          {copied ? (
            <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          )}
        </div>
      )}
    </div>
  );
}

// Copyable text component for expanded view
function CopyableText({ text }: { text: string | null }) {
  const [copied, setCopied] = useState(false);

  if (!text) return <div className="font-medium text-gray-400">—</div>;

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex items-center gap-2">
      <span className="font-medium">{text}</span>
      <button
        onClick={handleCopy}
        className="text-gray-400 hover:text-blue-600 transition-colors"
        title="Copy to clipboard"
      >
        {copied ? (
          <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        ) : (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
        )}
      </button>
    </div>
  );
}

// Hours display component
function HoursDisplay({ hours }: { hours: Record<string, { open: string; close: string } | null> | null }) {
  if (!hours) return <span className="text-gray-400">—</span>;
  
  const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
  const dayAbbr = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  
  // Group consecutive days with same hours (including closed days)
  type HoursGroup = { days: string; hours: { open: string; close: string } | null };
  const groups: HoursGroup[] = [];
  let i = 0;
  
  while (i < days.length) {
    const dayHours = hours[days[i]] || null;
    let j = i;
    
    // Find consecutive days with same hours (or same closed status)
    while (j < days.length) {
      const nextHours = hours[days[j]] || null;
      if (dayHours === null && nextHours === null) {
        j++;
      } else if (dayHours && nextHours && dayHours.open === nextHours.open && dayHours.close === nextHours.close) {
        j++;
      } else {
        break;
      }
    }
    
    const range = i === j - 1 ? dayAbbr[i] : `${dayAbbr[i]}-${dayAbbr[j - 1]}`;
    groups.push({ days: range, hours: dayHours });
    i = j;
  }
  
  return (
    <div className="space-y-0.5">
      {groups.map((group, idx) => (
        <div key={idx} className="flex items-center gap-2 text-sm">
          <span className={[
            "w-16 font-medium",
            group.hours ? "text-gray-900" : "text-red-500"
          ].join(" ")}>
            {group.days}
          </span>
          {group.hours ? (
            <span className="text-gray-600">
              {group.hours.open} – {group.hours.close}
            </span>
          ) : (
            <span className="text-red-400">Closed</span>
          )}
        </div>
      ))}
    </div>
  );
}

// Simple format for inline display (department tabs)
function formatHoursSimple(hours: Record<string, { open: string; close: string } | null> | null): string {
  if (!hours) return "—";
  
  const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
  const dayAbbr = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  
  const parts: string[] = [];
  let i = 0;
  
  while (i < days.length) {
    const dayHours = hours[days[i]];
    if (!dayHours) {
      i++;
      continue;
    }
    
    let j = i;
    while (j < days.length && hours[days[j]]?.open === dayHours.open && hours[days[j]]?.close === dayHours.close) {
      j++;
    }
    
    const range = i === j - 1 ? dayAbbr[i] : `${dayAbbr[i]}-${dayAbbr[j - 1]}`;
    parts.push(`${range} ${dayHours.open}-${dayHours.close}`);
    i = j;
  }
  
  return parts.join(", ") || "—";
}

