"use client";

import { useState, useEffect, use } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { supabase } from "@/app/lib/supabaseClient";
import type { ServiceType, DepartmentType } from "@/app/lib/database.types";
import FacilityAddressInput, { ParsedAddress } from "@/components/FacilityAddressInput";

const ADMIN_KEY = process.env.NEXT_PUBLIC_ADMIN_KEY;

type DepartmentEntry = {
  id?: string; // existing department id
  department_type_id: string;
  phone: string;
  fax: string;
  notes: string;
};

type ServiceEntry = {
  service_type_id: string;
  notes: string;
};

export default function EditFacilityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const searchParams = useSearchParams();
  const router = useRouter();
  const key = searchParams.get("key");

  const [authorized, setAuthorized] = useState(false);
  const [services, setServices] = useState<ServiceType[]>([]);
  const [departmentTypes, setDepartmentTypes] = useState<DepartmentType[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [success, setSuccess] = useState(false);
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
    notes: "",
  });
  const [selectedServices, setSelectedServices] = useState<ServiceEntry[]>([]);
  const [departments, setDepartments] = useState<DepartmentEntry[]>([]);

  // Check authorization
  useEffect(() => {
    if (key && key === ADMIN_KEY) {
      setAuthorized(true);
    }
  }, [key]);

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
          .single();

        if (facilityError) throw facilityError;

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
          notes: facility.notes || "",
        });

        // Fetch facility services
        const { data: facilityServices } = await supabase
          .from("facility_services")
          .select("service_type_id, notes")
          .eq("facility_id", id);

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
          .eq("facility_id", id);

        setDepartments(
          (facilityDepts || []).map((fd) => ({
            id: fd.id,
            department_type_id: fd.department_type_id,
            phone: fd.phone || "",
            fax: fd.fax || "",
            notes: fd.notes || "",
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

  const handleAddressSelect = (parsed: ParsedAddress) => {
    setForm({
      ...form,
      address: parsed.street,
      city: parsed.city,
      state: parsed.state,
      zip: parsed.zip,
      lat: parsed.lat,
      lng: parsed.lng,
    });
  };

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
      { department_type_id: departmentTypeId, phone: "", fax: "", notes: "" },
    ]);
  };

  const removeDepartment = (departmentTypeId: string) => {
    setDepartments(departments.filter((d) => d.department_type_id !== departmentTypeId));
  };

  const updateDepartment = (departmentTypeId: string, field: keyof DepartmentEntry, value: string) => {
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
      // Update facility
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
          notes: form.notes || null,
        })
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
          .insert(serviceInserts);
        if (servicesError) throw servicesError;
      }

      // Delete and re-insert departments
      await supabase.from("facility_departments").delete().eq("facility_id", id);
      const deptInserts = departments
        .filter((d) => d.phone || d.fax)
        .map((dept) => ({
          facility_id: id,
          department_type_id: dept.department_type_id,
          phone: dept.phone || null,
          fax: dept.fax || null,
          notes: dept.notes || null,
        }));
      if (deptInserts.length > 0) {
        const { error: deptError } = await supabase
          .from("facility_departments")
          .insert(deptInserts);
        if (deptError) throw deptError;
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

  // Not authorized
  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h1>
          <p className="text-gray-600">You need a valid admin key to access this page.</p>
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
                    </div>
                  ))}
                </div>
              )}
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

