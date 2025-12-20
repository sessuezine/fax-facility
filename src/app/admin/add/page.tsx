"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { supabase } from "@/app/lib/supabaseClient";
import type { ServiceType, DepartmentType } from "@/app/lib/database.types";

const ADMIN_KEY = process.env.NEXT_PUBLIC_ADMIN_KEY;

type DepartmentEntry = {
  department_type_id: string;
  phone: string;
  fax: string;
  notes: string;
};

export default function AddFacilityPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const key = searchParams.get("key");

  const [authorized, setAuthorized] = useState(false);
  const [services, setServices] = useState<ServiceType[]>([]);
  const [departmentTypes, setDepartmentTypes] = useState<DepartmentType[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [form, setForm] = useState({
    name: "",
    organization: "",
    address: "",
    city: "",
    state: "CA",
    zip: "",
    general_phone: "",
    general_fax: "",
    notes: "",
  });
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [departments, setDepartments] = useState<DepartmentEntry[]>([]);

  // Check authorization
  useEffect(() => {
    if (key && key === ADMIN_KEY) {
      setAuthorized(true);
    }
  }, [key]);

  // Fetch available services and department types
  useEffect(() => {
    if (!authorized) return;

    async function fetchData() {
      const [servicesRes, deptTypesRes] = await Promise.all([
        supabase.from("service_types").select("*").order("sort_order"),
        supabase.from("department_types").select("*").order("sort_order"),
      ]);
      setServices(servicesRes.data || []);
      setDepartmentTypes(deptTypesRes.data || []);
    }
    fetchData();
  }, [authorized]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const toggleService = (serviceId: string) => {
    setSelectedServices((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  };

  // Department management
  const addDepartment = (departmentTypeId: string) => {
    // Don't add if already exists
    if (departments.some(d => d.department_type_id === departmentTypeId)) return;
    
    setDepartments([
      ...departments,
      { department_type_id: departmentTypeId, phone: "", fax: "", notes: "" }
    ]);
  };

  const removeDepartment = (departmentTypeId: string) => {
    setDepartments(departments.filter(d => d.department_type_id !== departmentTypeId));
  };

  const updateDepartment = (departmentTypeId: string, field: keyof DepartmentEntry, value: string) => {
    setDepartments(departments.map(d => 
      d.department_type_id === departmentTypeId 
        ? { ...d, [field]: value }
        : d
    ));
  };

  const getDepartmentTypeName = (id: string) => {
    return departmentTypes.find(dt => dt.id === id)?.name || "Unknown";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Insert facility
      const { data: facility, error: facilityError } = await supabase
        .from("facilities")
        .insert({
          name: form.name,
          organization: form.organization || null,
          address: form.address || null,
          city: form.city || null,
          state: form.state || null,
          zip: form.zip || null,
          general_phone: form.general_phone || null,
          general_fax: form.general_fax || null,
          notes: form.notes || null,
        })
        .select()
        .single();

      if (facilityError) throw facilityError;

      // Insert services if any selected
      if (selectedServices.length > 0 && facility) {
        const serviceInserts = selectedServices.map((serviceId) => ({
          facility_id: facility.id,
          service_type_id: serviceId,
        }));

        const { error: servicesError } = await supabase
          .from("facility_services")
          .insert(serviceInserts);

        if (servicesError) throw servicesError;
      }

      // Insert departments if any added
      if (departments.length > 0 && facility) {
        const deptInserts = departments
          .filter(d => d.phone || d.fax) // Only insert if has at least phone or fax
          .map((dept) => ({
            facility_id: facility.id,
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
      }

      setSuccess(true);
      // Reset form
      setForm({
        name: "",
        organization: "",
        address: "",
        city: "",
        state: "CA",
        zip: "",
        general_phone: "",
        general_fax: "",
        notes: "",
      });
      setSelectedServices([]);
      setDepartments([]);

      // Redirect after 2 seconds
      setTimeout(() => {
        router.push("/");
      }, 2000);

    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add facility");
    } finally {
      setLoading(false);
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

  // Success state
  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-green-600 text-5xl mb-4">✓</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Facility Added!</h1>
          <p className="text-gray-600">Redirecting to home...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        <div className="mb-6">
          <button
            onClick={() => router.push("/")}
            className="text-blue-600 hover:text-blue-800 text-sm flex items-center gap-1"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Home
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-sm ring-1 ring-gray-100 p-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">Add New Facility</h1>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Info */}
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Basic Information</h2>
              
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
                  placeholder="e.g., Stanford Imaging Center"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Organization
                </label>
                <input
                  type="text"
                  name="organization"
                  value={form.organization}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                  placeholder="e.g., Stanford Health Care"
                />
              </div>
            </div>

            {/* Address */}
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Address</h2>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Street Address
                </label>
                <input
                  type="text"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                  placeholder="e.g., 300 Pasteur Dr"
                />
              </div>

              <div className="grid grid-cols-6 gap-3">
                <div className="col-span-3">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                    placeholder="e.g., Stanford"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    State
                  </label>
                  <input
                    type="text"
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                    placeholder="CA"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    ZIP
                  </label>
                  <input
                    type="text"
                    name="zip"
                    value={form.zip}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                    placeholder="e.g., 94305"
                  />
                </div>
              </div>
            </div>

            {/* Contact Info */}
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Contact Information</h2>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    General Phone
                  </label>
                  <input
                    type="tel"
                    name="general_phone"
                    value={form.general_phone}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                    placeholder="e.g., 650-555-1234"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    General Fax
                  </label>
                  <input
                    type="tel"
                    name="general_fax"
                    value={form.general_fax}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                    placeholder="e.g., 650-555-1235"
                  />
                </div>
              </div>
            </div>

            {/* Services */}
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Services Offered</h2>
              
              <div className="flex flex-wrap gap-2">
                {services.map((service) => (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => toggleService(service.id)}
                    className={[
                      "px-3 py-1.5 rounded-lg text-sm font-medium transition-colors",
                      selectedServices.includes(service.id)
                        ? service.category === "imaging"
                          ? "bg-blue-600 text-white"
                          : "bg-green-600 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200",
                    ].join(" ")}
                  >
                    {service.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Departments */}
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Departments</h2>
              <p className="text-sm text-gray-500">Add specific departments with their contact info (Radiology Scheduling, Medical Records, etc.)</p>
              
              {/* Add department buttons */}
              <div className="flex flex-wrap gap-2">
                {departmentTypes.map((deptType) => {
                  const isAdded = departments.some(d => d.department_type_id === deptType.id);
                  return (
                    <button
                      key={deptType.id}
                      type="button"
                      onClick={() => addDepartment(deptType.id)}
                      disabled={isAdded}
                      className={[
                        "px-3 py-1.5 rounded-lg text-sm font-medium transition-colors",
                        isAdded
                          ? "bg-purple-600 text-white cursor-default"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200",
                      ].join(" ")}
                    >
                      {isAdded ? "✓ " : "+ "}
                      {deptType.name}
                    </button>
                  );
                })}
              </div>

              {/* Department entries */}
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
                            onChange={(e) => updateDepartment(dept.department_type_id, "phone", e.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                            placeholder="e.g., 650-555-1234"
                          />
                        </div>
                        <div>
                          <label className="block text-sm text-gray-600 mb-1">Fax</label>
                          <input
                            type="tel"
                            value={dept.fax}
                            onChange={(e) => updateDepartment(dept.department_type_id, "fax", e.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                            placeholder="e.g., 650-555-1235"
                          />
                        </div>
                      </div>

                      <div className="mt-3">
                        <label className="block text-sm text-gray-600 mb-1">Notes (optional)</label>
                        <input
                          type="text"
                          value={dept.notes}
                          onChange={(e) => updateDepartment(dept.department_type_id, "notes", e.target.value)}
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                          placeholder="e.g., Ask for Maria, usually quick responses"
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
                placeholder="Any additional notes about this facility..."
              />
            </div>

            {/* Submit */}
            <div className="pt-4">
              <button
                type="submit"
                disabled={loading || !form.name}
                className={[
                  "w-full py-3 px-4 rounded-lg font-medium transition-colors",
                  loading || !form.name
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : "bg-blue-600 text-white hover:bg-blue-700",
                ].join(" ")}
              >
                {loading ? "Adding..." : "Add Facility"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

