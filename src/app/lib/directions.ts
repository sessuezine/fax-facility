// Google Directions API utility functions

export type DrivingRoute = {
  distance: string; // e.g., "87.3 mi"
  distanceValue: number; // in meters
  duration: string; // e.g., "1 hour 25 mins"
  durationValue: number; // in seconds
  polyline?: string; // encoded polyline for drawing route
};

// Simple in-memory cache to avoid duplicate API calls
const routeCache = new Map<string, DrivingRoute | null>();
const CACHE_TTL = 1000 * 60 * 60; // 1 hour

function getCacheKey(origin: { lat: number; lng: number }, destination: { lat: number; lng: number }): string {
  // Round to 4 decimal places (~11 meters precision) for cache hits
  const r = (n: number) => Math.round(n * 10000) / 10000;
  return `${r(origin.lat)},${r(origin.lng)}_${r(destination.lat)},${r(destination.lng)}`;
}

/**
 * Calculate driving distance and time between two points using Google Directions API
 */
export async function getDrivingRoute(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number }
): Promise<DrivingRoute | null> {
  // Check cache first
  const cacheKey = getCacheKey(origin, destination);
  const cached = routeCache.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }

  try {
    // Call our Next.js API route instead of Google directly (avoids CORS issues)
    const response = await fetch(
      `/api/directions?` +
        `origin=${origin.lat},${origin.lng}&` +
        `destination=${destination.lat},${destination.lng}`
    );

    if (!response.ok) {
      const error = await response.json();
      console.error("Directions API error:", error.message || error.error);
      routeCache.set(cacheKey, null);
      return null;
    }

    const result = await response.json() as DrivingRoute;

    // Cache the result
    routeCache.set(cacheKey, result);
    
    // Clear cache after TTL (simple implementation - in production you'd want timestamp-based)
    setTimeout(() => routeCache.delete(cacheKey), CACHE_TTL);

    return result;
  } catch (error) {
    console.error("Error fetching driving route:", error);
    routeCache.set(cacheKey, null);
    return null;
  }
}

