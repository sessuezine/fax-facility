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
 * POST /api/admin/facilities/[id]/services
 * Update facility services (admin only)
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
    const { services } = await request.json(); // Array of { service_type_id, notes }
    const adminClient = getAdminClient();

    // Delete existing services
    await adminClient.from('facility_services').delete().eq('facility_id', id);

    // Insert new services
    if (services && services.length > 0) {
      const { error } = await adminClient
        .from('facility_services')
        .insert(
          services.map((s: { service_type_id: string; notes: string | null }) => ({
            facility_id: id,
            service_type_id: s.service_type_id,
            notes: s.notes || null,
          }))
        );

      if (error) {
        return NextResponse.json(
          { error: error.message },
          { status: 400 }
        );
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating facility services:', error);
    return NextResponse.json(
      { error: 'Failed to update facility services' },
      { status: 500 }
    );
  }
}
