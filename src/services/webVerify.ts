import { ClaimType, WebVerificationResult } from '../types';
import { extractApiErrorMessage } from './apiError';

export async function runLiveWebVerification(params: {
  mediaType: ClaimType;
  content?: string;
  url?: string;
  imageBase64?: string;
  imageMimeType?: string;
}): Promise<WebVerificationResult> {
  const response = await fetch('/api/web-verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await response.json().catch(() => ({}))) as { error?: unknown };
  if (!response.ok) {
    throw new Error(
      extractApiErrorMessage(data.error, `Verification request failed (${response.status})`)
    );
  }

  return data as unknown as WebVerificationResult;
}
