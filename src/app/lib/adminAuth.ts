/**
 * Client-side admin authentication utilities
 * These functions call the server-side API routes
 */

/**
 * Authenticate admin with key
 */
export async function authenticateAdmin(key: string): Promise<boolean> {
  try {
    const response = await fetch('/api/admin/auth', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ key }),
    });

    if (!response.ok) {
      return false;
    }

    return true;
  } catch (error) {
    console.error('Admin authentication error:', error);
    return false;
  }
}

/**
 * Check if admin is currently authenticated
 */
export async function checkAdminAuth(): Promise<boolean> {
  try {
    const response = await fetch('/api/admin/auth', {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      return false;
    }

    const data = await response.json();
    return data.authenticated === true;
  } catch (error) {
    console.error('Admin auth check error:', error);
    return false;
  }
}

/**
 * Logout admin
 */
export async function logoutAdmin(): Promise<void> {
  try {
    await fetch('/api/admin/auth', {
      method: 'DELETE',
      credentials: 'include',
    });
  } catch (error) {
    console.error('Admin logout error:', error);
  }
}
