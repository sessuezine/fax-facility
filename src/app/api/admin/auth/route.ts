import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

// Admin key should be server-side only (not NEXT_PUBLIC)
const ADMIN_KEY = process.env.ADMIN_KEY;

/**
 * POST /api/admin/auth
 * Authenticate admin user with key
 */
export async function POST(request: NextRequest) {
  try {
    const { key } = await request.json();

    if (!ADMIN_KEY) {
      // If ADMIN_KEY not set, allow any key (fallback for development)
      // In production, you should always set ADMIN_KEY
      console.warn('ADMIN_KEY not set - allowing any key (development mode)');
    }

    // If ADMIN_KEY is set, validate against it
    // If not set, allow any key (development mode - less secure but won't break)
    if (ADMIN_KEY) {
      if (!key || key !== ADMIN_KEY) {
        return NextResponse.json(
          { error: 'Invalid admin key' },
          { status: 401 }
        );
      }
    } else {
      // Development mode: accept any non-empty key
      if (!key || key.trim() === '') {
        return NextResponse.json(
          { error: 'Admin key required' },
          { status: 401 }
        );
      }
    }

    // Set secure HTTP-only cookie for admin session
    // Expires in 24 hours
    const cookieStore = await cookies();
    cookieStore.set('admin_session', 'authenticated', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24, // 24 hours
      //maxAge: 60 * 60 (3600 seconds = 1 hour)
      //set authentication duration here
      path: '/',
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Admin auth error:', error);
    return NextResponse.json(
      { error: 'Authentication failed' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/auth
 * Logout admin user
 */
export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete('admin_session');
  return NextResponse.json({ success: true });
}

/**
 * GET /api/admin/auth
 * Check if admin is authenticated
 */
export async function GET() {
  const cookieStore = await cookies();
  const session = cookieStore.get('admin_session');
  
  return NextResponse.json({
    authenticated: session?.value === 'authenticated',
  });
}
