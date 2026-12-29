import { verifyClaimWithGemini, WebVerifyRequestBody } from '../src/services/serverApi.js';

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as WebVerifyRequestBody;
    const xff = request.headers.get('x-forwarded-for');
    const clientIp = xff ? xff.split(',')[0].trim() : 'edge';
    const outcome = await verifyClaimWithGemini(body, process.env.GEMINI_API_KEY, clientIp);
    return Response.json(outcome.body, { status: outcome.status });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Unable to process web verification request.';
    return Response.json({ error: message }, { status: 500 });
  }
}
