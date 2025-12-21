import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const origin = searchParams.get('origin');
  const destination = searchParams.get('destination');
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!origin || !destination || !apiKey) {
    return NextResponse.json(
      { error: 'Missing required parameters' },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/directions/json?` +
        `origin=${origin}&` +
        `destination=${destination}&` +
        `departure_time=now&` +
        `traffic_model=best_guess&` +
        `key=${apiKey}`
    );

    const data = await response.json();

    if (data.status !== 'OK') {
      return NextResponse.json(
        { error: data.status, message: data.error_message || 'Directions API error' },
        { status: 400 }
      );
    }

    if (!data.routes || data.routes.length === 0) {
      return NextResponse.json(
        { error: 'No routes found' },
        { status: 404 }
      );
    }

    const route = data.routes[0];
    const leg = route.legs[0];

    // Use traffic-aware duration if available, otherwise fall back to base duration
    const duration = leg.duration_in_traffic || leg.duration;

    return NextResponse.json({
      distance: leg.distance.text,
      distanceValue: leg.distance.value,
      duration: duration.text,
      durationValue: duration.value,
      polyline: route.overview_polyline?.points,
    });
  } catch (error) {
    console.error('Error fetching directions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch directions' },
      { status: 500 }
    );
  }
}

