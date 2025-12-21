// Database Types for HepFax
// Auto-generate with: npx supabase gen types typescript --local > src/app/lib/database.types.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

// Hours format
export type HoursSchedule = {
  [day: string]: { open: string; close: string } | null;
} | null;

export type Database = {
  public: {
    Tables: {
      department_types: {
        Row: {
          id: string;
          name: string;
          code: string;
          description: string | null;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          code: string;
          description?: string | null;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          code?: string;
          description?: string | null;
          sort_order?: number;
          created_at?: string;
        };
      };
      service_types: {
        Row: {
          id: string;
          name: string;
          code: string;
          category: string;
          description: string | null;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          code: string;
          category: string;
          description?: string | null;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          code?: string;
          category?: string;
          description?: string | null;
          sort_order?: number;
          created_at?: string;
        };
      };
      facilities: {
        Row: {
          id: string;
          name: string;
          organization: string | null;
          address: string | null;
          city: string | null;
          state: string | null;
          zip: string | null;
          lat: number | null;
          lng: number | null;
          general_phone: string | null;
          general_fax: string | null;
          website: string | null;
          hours: HoursSchedule;
          notes: string | null;
          last_verified_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          organization?: string | null;
          address?: string | null;
          city?: string | null;
          state?: string | null;
          zip?: string | null;
          lat?: number | null;
          lng?: number | null;
          general_phone?: string | null;
          general_fax?: string | null;
          website?: string | null;
          hours?: HoursSchedule;
          notes?: string | null;
          last_verified_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          organization?: string | null;
          address?: string | null;
          city?: string | null;
          state?: string | null;
          zip?: string | null;
          lat?: number | null;
          lng?: number | null;
          general_phone?: string | null;
          general_fax?: string | null;
          website?: string | null;
          hours?: HoursSchedule;
          notes?: string | null;
          last_verified_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      facility_departments: {
        Row: {
          id: string;
          facility_id: string;
          department_type_id: string;
          phone: string | null;
          fax: string | null;
          hours: HoursSchedule;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          facility_id: string;
          department_type_id: string;
          phone?: string | null;
          fax?: string | null;
          hours?: HoursSchedule;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          facility_id?: string;
          department_type_id?: string;
          phone?: string | null;
          fax?: string | null;
          hours?: HoursSchedule;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      facility_services: {
        Row: {
          id: string;
          facility_id: string;
          service_type_id: string;
          available: boolean;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          facility_id: string;
          service_type_id: string;
          available?: boolean;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          facility_id?: string;
          service_type_id?: string;
          available?: boolean;
          notes?: string | null;
          created_at?: string;
        };
      };
      contacts: {
        Row: {
          id: string;
          facility_id: string;
          facility_department_id: string | null;
          name: string;
          role: string | null;
          phone: string | null;
          email: string | null;
          notes: string | null;
          last_contacted: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          facility_id: string;
          facility_department_id?: string | null;
          name: string;
          role?: string | null;
          phone?: string | null;
          email?: string | null;
          notes?: string | null;
          last_contacted?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          facility_id?: string;
          facility_department_id?: string | null;
          name?: string;
          role?: string | null;
          phone?: string | null;
          email?: string | null;
          notes?: string | null;
          last_contacted?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      facility_relationships: {
        Row: {
          id: string;
          facility_id: string;
          related_facility_id: string;
          relationship_type: string;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          facility_id: string;
          related_facility_id: string;
          relationship_type: string;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          facility_id?: string;
          related_facility_id?: string;
          relationship_type?: string;
          notes?: string | null;
          created_at?: string;
        };
      };
    };
  };
};

// Convenience types for use in components
export type DepartmentType = Database['public']['Tables']['department_types']['Row'];
export type ServiceType = Database['public']['Tables']['service_types']['Row'];
export type Facility = Database['public']['Tables']['facilities']['Row'];
export type FacilityDepartment = Database['public']['Tables']['facility_departments']['Row'];
export type FacilityService = Database['public']['Tables']['facility_services']['Row'];
export type Contact = Database['public']['Tables']['contacts']['Row'];
export type FacilityRelationship = Database['public']['Tables']['facility_relationships']['Row'];

// Extended types with joins
export type FacilityWithDetails = Facility & {
  departments: (FacilityDepartment & { department_type: DepartmentType })[];
  services: (FacilityService & { service_type: ServiceType })[];
  contacts: Contact[];
  relationships: (FacilityRelationship & { related_facility: Facility })[];
};

export type FacilityDepartmentWithType = FacilityDepartment & {
  department_type: DepartmentType;
  contacts?: Contact[];
};

// Service with notes for facility view
export type ServiceWithNotes = Pick<ServiceType, 'id' | 'name' | 'code' | 'category'> & {
  notes: string | null;
};

// Facility with services for list view
export type FacilityWithServices = Facility & {
  services: ServiceWithNotes[];
};
