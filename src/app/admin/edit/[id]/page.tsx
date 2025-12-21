"use client";

import { useState, useEffect, use, Suspense, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { supabase } from "@/app/lib/supabaseClient";
import type { ServiceType, DepartmentType, Facility, FacilityService, FacilityDepartment } from "@/app/lib/database.types";
import FacilityAddressInput, { ParsedAddress } from "@/components/FacilityAddressInput";
import { checkAdminAuth, authenticateAdmin } from "@/app/lib/adminAuth";

// Prevent static generation - this page requires runtime data
export const dynamic = 'force-dynamic';

type ContactEntry = {
  id?: string; // existing contact id
  name: string;
  role: string;
  phone: string;
  email: string;
  notes: string;
};

type DepartmentEntry = {
  id?: string; // existing department id
  department_type_id: string;
  phone: string;
  fax: string;
  notes: string;
  contacts: ContactEntry[];
};

type ServiceEntry = {
  service_type_id: string;
  notes: string;
};

function EditFacilityPageContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const searchParams = useSearchParams();
  const router = useRouter();
  const key = searchParams.get("key"); // For initial login

  const [authorized, setAuthorized] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [adminKey, setAdminKey] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [services, setServices] = useState<ServiceType[]>([]);
  const [departmentTypes, setDepartmentTypes] = useState<DepartmentType[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [verifySuccess, setVerifySuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Form state
  const [form, setForm] = useState({
    name: "",
    organization: "",
    address: "",
    city: "",
    state: "CA",
    zip: "",
    lat: null as number | null,
    lng: null as number | null,
    general_phone: "",
    general_fax: "",
    website: "",
    notes: "",
  });
  
  // Hours state
  const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;
  const [hours, setHours] = useState<Record<string, { open: string; close: string } | null>>({
    monday: null,
    tuesday: null,
    wednesday: null,
    thursday: null,
    friday: null,
    saturday: null,
    sunday: null,
  });
  
  const updateHours = (day: string, field: "open" | "close", value: string) => {
    setHours(prev => ({
      ...prev,
      [day]: prev[day] ? { ...prev[day]!, [field]: value } : { open: "", close: "", [field]: value }
    }));
  };
  
  const toggleDayEnabled = (day: string) => {
    setHours(prev => ({
      ...prev,
      [day]: prev[day] ? null : { open: "09:00", close: "17:00" }
    }));
  };
  const [selectedServices, setSelectedServices] = useState<ServiceEntry[]>([]);
  const [departments, setDepartments] = useState<DepartmentEntry[]>([]);

  // Check if already authenticated
  useEffect(() => {
    async function checkAuth() {
      const isAuth = await checkAdminAuth();
      if (isAuth) {
        setAuthorized(true);
      } else if (key) {
        // Try to authenticate with key from URL
        const success = await authenticateAdmin(key);
        if (success) {
          setAuthorized(true);
        } else {
          setAuthError("Invalid admin key");
        }
      }
      setCheckingAuth(false);
    }
    checkAuth();
  }, [key]);

  // Handle login form submission
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const success = await authenticateAdmin(adminKey);
    if (success) {
      setAuthorized(true);
      setAdminKey("");
    } else {
      setAuthError("Invalid admin key");
    }
  };

  // Fetch facility data and options
  useEffect(() => {
    if (!authorized) return;

    async function fetchData() {
      setLoading(true);
      try {
        // Fetch service types and department types
        const [servicesRes, deptTypesRes] = await Promise.all([
          supabase.from("service_types").select("*").order("sort_order"),
          supabase.from("department_types").select("*").order("sort_order"),
        ]);
        setServices(servicesRes.data || []);
        setDepartmentTypes(deptTypesRes.data || []);

        // Fetch facility
        const { data: facility, error: facilityError } = await supabase
          .from("facilities")
          .select("*")
          .eq("id", id)
          .single() as { data: Facility | null; error: Error | null };

        if (facilityError) throw facilityError;
        if (!facility) throw new Error("Facility not found");

        // Populate form
        setForm({
          name: facility.name || "",
          organization: facility.organization || "",
          address: facility.address || "",
          city: facility.city || "",
          state: facility.state || "CA",
          zip: facility.zip || "",
          lat: facility.lat,
          lng: facility.lng,
          general_phone: facility.general_phone || "",
          general_fax: facility.general_fax || "",
          website: facility.website || "",
          notes: facility.notes || "",
        });
        
        // Populate hours
        if (facility.hours && typeof facility.hours === 'object') {
          setHours(facility.hours as Record<string, { open: string; close: string } | null>);
        }

        // Fetch facility services
        const { data: facilityServices } = await supabase
          .from("facility_services")
          .select("service_type_id, notes")
          .eq("facility_id", id) as { data: Pick<FacilityService, 'service_type_id' | 'notes'>[] | null };

        setSelectedServices(
          (facilityServices || []).map((fs) => ({
            service_type_id: fs.service_type_id,
            notes: fs.notes || "",
          }))
        );

        // Fetch facility departments
        const { data: facilityDepts } = await supabase
          .from("facility_departments")
          .select("id, department_type_id, phone, fax, notes")
          .eq("facility_id", id) as { data: Pick<FacilityDepartment, 'id' | 'department_type_id' | 'phone' | 'fax' | 'notes'>[] | null };

        // Fetch contacts for all departments
        const { data: allContacts } = await supabase
          .from("contacts")
          .select("id, facility_department_id, name, role, phone, email, notes")
          .eq("facility_id", id) as { data: { id: string; facility_department_id: string | null; name: string | null; role: string | null; phone: string | null; email: string | null; notes: string | null; }[] | null };

        setDepartments(
          (facilityDepts || []).map((fd) => ({
            id: fd.id,
            department_type_id: fd.department_type_id,
            phone: fd.phone || "",
            fax: fd.fax || "",
            notes: fd.notes || "",
            contacts: (allContacts || [])
              .filter(c => c.facility_department_id === fd.id)
              .map(c => ({
                id: c.id,
                name: c.name || "",
                role: c.role || "",
                phone: c.phone || "",
                email: c.email || "",
                notes: c.notes || "",
              })),
          }))
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load facility");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [authorized, id]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleAddressSelect = useCallback((parsed: ParsedAddress) => {
    setForm((prevForm) => ({
      ...prevForm,
      address: parsed.street,
      city: parsed.city,
      state: parsed.state,
      zip: parsed.zip,
      lat: parsed.lat,
      lng: parsed.lng,
    }));
  }, []);

  // Service management
  const toggleService = (serviceId: string) => {
    setSelectedServices((prev) => {
      const exists = prev.find((s) => s.service_type_id === serviceId);
      if (exists) {
        return prev.filter((s) => s.service_type_id !== serviceId);
      }
      return [...prev, { service_type_id: serviceId, notes: "" }];
    });
  };

  const updateServiceNotes = (serviceId: string, notes: string) => {
    setSelectedServices((prev) =>
      prev.map((s) => (s.service_type_id === serviceId ? { ...s, notes } : s))
    );
  };

  const isServiceSelected = (serviceId: string) => {
    return selectedServices.some((s) => s.service_type_id === serviceId);
  };

  // Department management
  const addDepartment = (departmentTypeId: string) => {
    if (departments.some((d) => d.department_type_id === departmentTypeId)) return;
    setDepartments([
      ...departments,
      { department_type_id: departmentTypeId, phone: "", fax: "", notes: "", contacts: [] },
    ]);
  };

  const removeDepartment = (departmentTypeId: string) => {
    setDepartments(departments.filter((d) => d.department_type_id !== departmentTypeId));
  };

  // Contact management within departments
  const addContact = (departmentTypeId: string) => {
    setDepartments(departments.map(d =>
      d.department_type_id === departmentTypeId
        ? { ...d, contacts: [...d.contacts, { name: "", role: "", phone: "", email: "", notes: "" }] }
        : d
    ));
  };

  const removeContact = (departmentTypeId: string, contactIndex: number) => {
    setDepartments(departments.map(d =>
      d.department_type_id === departmentTypeId
        ? { ...d, contacts: d.contacts.filter((_, i) => i !== contactIndex) }
        : d
    ));
  };

  const updateContact = (departmentTypeId: string, contactIndex: number, field: keyof ContactEntry, value: string) => {
    setDepartments(departments.map(d =>
      d.department_type_id === departmentTypeId
        ? {
            ...d,
            contacts: d.contacts.map((c, i) =>
              i === contactIndex ? { ...c, [field]: value } : c
            )
          }
        : d
    ));
  };

  const updateDepartment = (departmentTypeId: string, field: "phone" | "fax" | "notes", value: string) => {
    setDepartments(
      departments.map((d) =>
        d.department_type_id === departmentTypeId ? { ...d, [field]: value } : d
      )
    );
  };

  const getDepartmentTypeName = (dtId: string) => {
    return departmentTypes.find((dt) => dt.id === dtId)?.name || "Unknown";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      // Update facility (auto-update last_verified_at on save)
      const { error: facilityError } = await supabase
        .from("facilities")
        .update({
          name: form.name,
          organization: form.organization || null,
          address: form.address || null,
          city: form.city || null,
          state: form.state || null,
          zip: form.zip || null,
          lat: form.lat,
          lng: form.lng,
          general_phone: form.general_phone || null,
          general_fax: form.general_fax || null,
          website: form.website || null,
          hours: Object.values(hours).some(h => h !== null) ? hours : null,
          notes: form.notes || null,
          last_verified_at: new Date().toISOString(),
        } as never)
        .eq("id", id);

      if (facilityError) throw facilityError;

      // Delete and re-insert services
      await supabase.from("facility_services").delete().eq("facility_id", id);
      if (selectedServices.length > 0) {
        const serviceInserts = selectedServices.map((service) => ({
          facility_id: id,
          service_type_id: service.service_type_id,
          notes: service.notes || null,
        }));
        const { error: servicesError } = await supabase
          .from("facility_services")
          .insert(serviceInserts as never);
        if (servicesError) throw servicesError;
      }

      // Delete existing contacts and departments (will re-insert)
      await supabase.from("contacts").delete().eq("facility_id", id);
      await supabase.from("facility_departments").delete().eq("facility_id", id);

      // Insert departments and their contacts
      for (const dept of departments) {
        // Only insert if has at least phone, fax, or contacts
        if (!dept.phone && !dept.fax && dept.contacts.length === 0) continue;

        // Insert department and get ID back
        const { data: insertedDept, error: deptError } = await supabase
          .from("facility_departments")
          .insert({
            facility_id: id,
            department_type_id: dept.department_type_id,
            phone: dept.phone || null,
            fax: dept.fax || null,
            notes: dept.notes || null,
          } as never)
          .select()
          .single() as { data: { id: string } | null; error: Error | null };

        if (deptError) throw deptError;

        // Insert contacts for this department
        if (insertedDept && dept.contacts.length > 0) {
          const contactInserts = dept.contacts
            .filter(c => c.name) // Only insert contacts with a name
            .map(c => ({
              facility_id: id,
              facility_department_id: insertedDept.id,
              name: c.name,
              role: c.role || null,
              phone: c.phone || null,
              email: c.email || null,
              notes: c.notes || null,
            }));

          if (contactInserts.length > 0) {
            const { error: contactError } = await supabase
              .from("contacts")
              .insert(contactInserts as never);

            if (contactError) throw contactError;
          }
        }
      }

      setSuccess(true);
      setTimeout(() => {
        router.push("/");
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update facility");
    } finally {
      setSaving(false);
    }
  };

  // Mark facility as verified without making changes
  const handleVerify = async () => {
    setVerifying(true);
    setError(null);
    setVerifySuccess(false);

    try {
      const { error } = await supabase
        .from("facilities")
        .update({ last_verified_at: new Date().toISOString() } as never)
        .eq("id", id);

      if (error) throw error;

      setVerifySuccess(true);
      setTimeout(() => setVerifySuccess(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to verify facility");
    } finally {
      setVerifying(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setError(null);

    try {
      // Delete related data first (foreign keys)
      await supabase.from("facility_services").delete().eq("facility_id", id);
      await supabase.from("facility_departments").delete().eq("facility_id", id);
      await supabase.from("contacts").delete().eq("facility_id", id);
      await supabase.from("facility_relationships").delete().eq("facility_id", id);
      await supabase.from("facility_relationships").delete().eq("related_facility_id", id);

      // Delete facility
      const { error } = await supabase.from("facilities").delete().eq("id", id);
      if (error) throw error;

      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete facility");
      setDeleting(false);
    }
  };

  // Check authorization or show login
  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-500">Checking authentication...</div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full px-4">
          <div className="bg-white rounded-xl shadow-sm ring-1 ring-gray-100 p-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Admin Login</h1>
            <p className="text-gray-600 mb-6">Enter your admin key to access this page.</p>
            
            {authError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {authError}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Admin Key
                </label>
                <input
                  type="password"
                  value={adminKey}
                  onChange={(e) => setAdminKey(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                  placeholder="Enter admin key"
                  autoFocus
                />
              </div>
              <button
                type="submit"
                className="w-full py-2 px-4 rounded-lg font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors"
              >
                Login
              </button>
            </form>

            <div className="mt-4 text-center">
              <button
                onClick={() => router.push("/")}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                ← Back to Home
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Loading
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-500">Loading facility...</div>
      </div>
    );
  }

  // Success state
  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-green-600 text-5xl mb-4">✓</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Facility Updated!</h1>
          <p className="text-gray-600">Redirecting to home...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-2xl mx-auto px-4">
          <div className="mb-6 flex items-center justify-between">
            <button
              onClick={() => router.push("/")}
              className="text-blue-600 hover:text-blue-800 text-sm flex items-center gap-1"
            >
              👈 Back to Home
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="text-red-600 hover:text-red-800 text-sm"
            >
              Delete Facility
            </button>
          </div>

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 max-w-md mx-4">
              <h2 className="text-lg font-bold text-gray-900 mb-2">Delete Facility?</h2>
              <p className="text-gray-600 mb-4">
                This will permanently delete <strong>{form.name}</strong> and all its associated data
                (departments, services, contacts).
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 py-2 px-4 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex-1 py-2 px-4 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {deleting ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm ring-1 ring-gray-100 p-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">Edit Facility</h1>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Info */}
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                Basic Information
              </h2>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Facility Name *
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  value={form.name}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Organization</label>
                <input
                  type="text"
                  name="organization"
                  value={form.organization}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>

            {/* Address */}
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Address</h2>

              <FacilityAddressInput onAddressSelect={handleAddressSelect} />

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Street Address</label>
                <input
                  type="text"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-6 gap-3">
                <div className="col-span-3">
                  <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                  <input
                    type="text"
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
                  <input
                    type="text"
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">ZIP</label>
                  <input
                    type="text"
                    name="zip"
                    value={form.zip}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              {form.lat && form.lng && (
                <div className="text-xs text-green-600 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Coordinates: {form.lat.toFixed(4)}, {form.lng.toFixed(4)}
                </div>
              )}
            </div>

            {/* Contact Info */}
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                Contact Information
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">General Phone</label>
                  <input
                    type="tel"
                    name="general_phone"
                    value={form.general_phone}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">General Fax</label>
                  <input
                    type="tel"
                    name="general_fax"
                    value={form.general_fax}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Website</label>
                <input
                  type="url"
                  name="website"
                  value={form.website}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                  placeholder="e.g., https://www.hospital.com"
                />
              </div>
            </div>

            {/* Services */}
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                Services Offered
              </h2>

              <div className="flex flex-wrap gap-2">
                {services.map((service) => (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => toggleService(service.id)}
                    className={[
                      "px-3 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                      isServiceSelected(service.id)
                        ? service.category === "imaging"
                          ? "bg-blue-600 text-white"
                          : "bg-green-600 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200",
                    ].join(" ")}
                  >
                    {isServiceSelected(service.id) ? "✓ " : "+ "}
                    {service.name}
                  </button>
                ))}
              </div>

              {selectedServices.length > 0 && (
                <div className="space-y-3 mt-4">
                  {selectedServices.map((selectedService) => {
                    const service = services.find((s) => s.id === selectedService.service_type_id);
                    if (!service) return null;
                    return (
                      <div
                        key={selectedService.service_type_id}
                        className="p-3 bg-gray-50 rounded-lg border border-gray-200"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span
                            className={[
                              "text-sm font-medium",
                              service.category === "imaging" ? "text-blue-700" : "text-green-700",
                            ].join(" ")}
                          >
                            {service.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleService(service.id)}
                            className="text-red-500 hover:text-red-700 text-xs"
                          >
                            Remove
                          </button>
                        </div>
                        <input
                          type="text"
                          value={selectedService.notes}
                          onChange={(e) => updateServiceNotes(service.id, e.target.value)}
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                          placeholder="e.g., Won't do US limited for abd pain dx"
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Departments */}
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                Departments
              </h2>

              <div className="flex flex-wrap gap-2">
                {departmentTypes.map((deptType) => {
                  const isAdded = departments.some((d) => d.department_type_id === deptType.id);
                  return (
                    <button
                      key={deptType.id}
                      type="button"
                      onClick={() => addDepartment(deptType.id)}
                      disabled={isAdded}
                      className={[
                        "px-3 py-1.5 rounded-lg text-sm font-medium transition-colors",
                        isAdded
                          ? "bg-purple-600 text-white"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200",
                        !isAdded && "cursor-pointer",
                      ].filter(Boolean).join(" ")}
                    >
                      {isAdded ? "✓ " : "+ "}
                      {deptType.name}
                    </button>
                  );
                })}
              </div>

              {departments.length > 0 && (
                <div className="space-y-4 mt-4">
                  {departments.map((dept) => (
                    <div
                      key={dept.department_type_id}
                      className="p-4 bg-gray-50 rounded-lg border border-gray-200"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-medium text-gray-900">
                          {getDepartmentTypeName(dept.department_type_id)}
                        </h3>
                        <button
                          type="button"
                          onClick={() => removeDepartment(dept.department_type_id)}
                          className="text-red-500 hover:text-red-700 text-sm"
                        >
                          Remove
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-sm text-gray-600 mb-1">Phone</label>
                          <input
                            type="tel"
                            value={dept.phone}
                            onChange={(e) =>
                              updateDepartment(dept.department_type_id, "phone", e.target.value)
                            }
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-sm text-gray-600 mb-1">Fax</label>
                          <input
                            type="tel"
                            value={dept.fax}
                            onChange={(e) =>
                              updateDepartment(dept.department_type_id, "fax", e.target.value)
                            }
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                          />
                        </div>
                      </div>

                      <div className="mt-3">
                        <label className="block text-sm text-gray-600 mb-1">Notes</label>
                        <input
                          type="text"
                          value={dept.notes}
                          onChange={(e) =>
                            updateDepartment(dept.department_type_id, "notes", e.target.value)
                          }
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                        />
                      </div>

                      {/* Contacts for this department */}
                      <div className="mt-4 pt-4 border-t border-gray-200">
                        <div className="flex items-center justify-between mb-2">
                          <label className="block text-sm font-medium text-gray-700">Contacts</label>
                          <button
                            type="button"
                            onClick={() => addContact(dept.department_type_id)}
                            className="text-blue-600 hover:text-blue-700 text-sm cursor-pointer"
                          >
                            + Add Contact
                          </button>
                        </div>

                        {dept.contacts.length === 0 ? (
                          <p className="text-sm text-gray-500 italic">No contacts added</p>
                        ) : (
                          <div className="space-y-3">
                            {dept.contacts.map((contact, contactIdx) => (
                              <div key={contactIdx} className="p-3 bg-white rounded border border-gray-200">
                                <div className="flex justify-between items-start mb-2">
                                  <span className="text-xs font-medium text-gray-500">Contact {contactIdx + 1}</span>
                                  <button
                                    type="button"
                                    onClick={() => removeContact(dept.department_type_id, contactIdx)}
                                    className="text-red-500 hover:text-red-700 text-xs cursor-pointer"
                                  >
                                    Remove
                                  </button>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="block text-xs text-gray-500 mb-1">Name *</label>
                                    <input
                                      type="text"
                                      value={contact.name}
                                      onChange={(e) => updateContact(dept.department_type_id, contactIdx, "name", e.target.value)}
                                      className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                                      placeholder="e.g., Maria Garcia"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs text-gray-500 mb-1">Role</label>
                                    <input
                                      type="text"
                                      value={contact.role}
                                      onChange={(e) => updateContact(dept.department_type_id, contactIdx, "role", e.target.value)}
                                      className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                                      placeholder="e.g., Coordinator"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs text-gray-500 mb-1">Phone</label>
                                    <input
                                      type="tel"
                                      value={contact.phone}
                                      onChange={(e) => updateContact(dept.department_type_id, contactIdx, "phone", e.target.value)}
                                      className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                                      placeholder="e.g., 650-555-1234"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs text-gray-500 mb-1">Email</label>
                                    <input
                                      type="email"
                                      value={contact.email}
                                      onChange={(e) => updateContact(dept.department_type_id, contactIdx, "email", e.target.value)}
                                      className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                                      placeholder="e.g., maria@example.com"
                                    />
                                  </div>
                                </div>
                                <div className="mt-2">
                                  <label className="block text-xs text-gray-500 mb-1">Notes</label>
                                  <input
                                    type="text"
                                    value={contact.notes}
                                    onChange={(e) => updateContact(dept.department_type_id, contactIdx, "notes", e.target.value)}
                                    className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                                    placeholder="e.g., Best contact for urgent requests"
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Hours */}
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Hours of Operation</h2>
              <p className="text-sm text-gray-500">Click a day to enable/disable, then set hours</p>
              
              <div className="space-y-2">
                {DAYS.map((day) => (
                  <div key={day} className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => toggleDayEnabled(day)}
                      className={[
                        "w-24 py-1.5 px-3 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                        hours[day]
                          ? "bg-blue-600 text-white"
                          : "bg-gray-100 text-gray-500",
                      ].join(" ")}
                    >
                      {day.charAt(0).toUpperCase() + day.slice(1, 3)}
                    </button>
                    {hours[day] && (
                      <>
                        <input
                          type="time"
                          value={hours[day]?.open || ""}
                          onChange={(e) => updateHours(day, "open", e.target.value)}
                          className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                        />
                        <span className="text-gray-400">to</span>
                        <input
                          type="time"
                          value={hours[day]?.close || ""}
                          onChange={(e) => updateHours(day, "close", e.target.value)}
                          className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                        />
                      </>
                    )}
                    {!hours[day] && (
                      <span className="text-sm text-gray-400">Closed</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Notes</h2>
              <textarea
                name="notes"
                value={form.notes}
                onChange={handleChange}
                rows={3}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
              />
            </div>

            {/* Submit */}
            <div className="pt-4">
              {/* Mark as Verified button - for confirming info without changes */}
              <button
                type="button"
                onClick={handleVerify}
                disabled={verifying}
                className={[
                  "w-full py-3 px-4 rounded-lg font-medium transition-colors border-2",
                  verifying
                    ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
                    : verifySuccess
                    ? "bg-green-50 text-green-700 border-green-500"
                    : "bg-white text-green-600 border-green-500 hover:bg-green-50",
                ].join(" ")}
              >
                {verifying ? "Verifying..." : verifySuccess ? "✓ Verified!" : "Mark as Verified"}
              </button>

              <button
                type="submit"
                disabled={saving || !form.name}
                className={[
                  "w-full py-3 px-4 rounded-lg font-medium transition-colors",
                  saving || !form.name
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : "bg-blue-600 text-white hover:bg-blue-700",
                ].join(" ")}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function EditFacilityPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">Loading...</div>
      </div>
    }>
      <EditFacilityPageContent params={params} />
    </Suspense>
  );
}

