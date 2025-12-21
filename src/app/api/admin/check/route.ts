import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

/**
 * GET /api/admin/check
 * Server-side check for admin authentication
 * Used by API routes that need admin access
 */
export async function GET() {
  const cookieStore = await cookies();
  const session = cookieStore.get('admin_session');
  
  const isAuthenticated = session?.value === 'authenticated';
  
  if (!isAuthenticated) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }
  
  return NextResponse.json({ authenticated: true });
}

/**
 * Helper function to check admin auth in other API routes
 */
export async function requireAdmin() {
  const cookieStore = await cookies();
  const session = cookieStore.get('admin_session');
  
  if (session?.value !== 'authenticated') {
    throw new Error('Unauthorized');
  }
  
  return true;
}
