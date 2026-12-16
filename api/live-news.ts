import { fetchLiveNewsWire } from '../src/services/serverApi.js';

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const force = url.searchParams.get('refresh') === '1';
    const data = await fetchLiveNewsWire(force);

    if (data.items.length === 0) {
      return Response.json(
        {
          error: 'Live news wire feeds are temporarily unreachable. Try refreshing shortly.',
          items: [],
          fetched_at: new Date().toISOString(),
          active_sources: [],
          cached: false,
        },
        { status: 503 }
      );
    }

    return Response.json(data, {
      status: 200,
      headers: {
        'Cache-Control': force ? 'no-store' : 'public, s-maxage=60, stale-while-revalidate=120',
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to fetch live news wire.';
    return Response.json({ error: message }, { status: 502 });
  }
}
