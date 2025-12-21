import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/app/lib/database.types';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const getAdminClient = () => {
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Supabase admin client not configured');
  }
  return createClient<Database>(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
};

async function checkAdminAuth() {
  const cookieStore = await cookies();
  const session = cookieStore.get('admin_session');
  return session?.value === 'authenticated';
}

/**
 * POST /api/admin/facilities/[id]/departments
 * Update facility departments and contacts (admin only)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await checkAdminAuth())) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const { departments } = await request.json(); // Array of department entries with contacts
    const adminClient = getAdminClient();

    // Delete existing departments and contacts
    await adminClient.from('contacts').delete().eq('facility_id', id);
    await adminClient.from('facility_departments').delete().eq('facility_id', id);

    // Insert departments and their contacts
    for (const dept of departments || []) {
      // Only insert if has at least phone, fax, or contacts
      if (!dept.phone && !dept.fax && (!dept.contacts || dept.contacts.length === 0)) {
        continue;
      }

      // Insert department
      const { data: insertedDept, error: deptError } = await adminClient
        .from('facility_departments')
        .insert({
          facility_id: id,
          department_type_id: dept.department_type_id,
          phone: dept.phone || null,
          fax: dept.fax || null,
          notes: dept.notes || null,
        })
        .select()
        .single();

      if (deptError) {
        return NextResponse.json(
          { error: deptError.message },
          { status: 400 }
        );
      }

      // Insert contacts for this department
      if (insertedDept && dept.contacts && dept.contacts.length > 0) {
        const contactInserts = dept.contacts
          .filter((c: { name: string }) => c.name) // Only insert contacts with a name
          .map((c: { name: string; role: string; phone: string; email: string; notes: string }) => ({
            facility_id: id,
            facility_department_id: insertedDept.id,
            name: c.name,
            role: c.role || null,
            phone: c.phone || null,
            email: c.email || null,
            notes: c.notes || null,
          }));

        if (contactInserts.length > 0) {
          const { error: contactError } = await adminClient
            .from('contacts')
            .insert(contactInserts);

          if (contactError) {
            return NextResponse.json(
              { error: contactError.message },
              { status: 400 }
            );
          }
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating facility departments:', error);
    return NextResponse.json(
      { error: 'Failed to update facility departments' },
      { status: 500 }
    );
  }
}
