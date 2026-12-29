import {
  ClaimType,
  ExtractedArticlePayload,
  ReviewQueueItem,
  ScreenshotOcrResult,
  ShareableReportCard,
  VerdictLabel,
  WebVerificationResult,
} from '../types';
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

export async function fetchArticleFromServer(url: string): Promise<ExtractedArticlePayload> {
  const response = await fetch('/api/fetch-article', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });

  const data = (await response.json().catch(() => ({}))) as { error?: unknown };
  if (!response.ok) {
    throw new Error(
      extractApiErrorMessage(data.error, `Article fetch failed (${response.status})`)
    );
  }

  return data as unknown as ExtractedArticlePayload;
}

export async function ocrScreenshotOnServer(params: {
  imageBase64: string;
  imageMimeType: string;
}): Promise<ScreenshotOcrResult> {
  const response = await fetch('/api/ocr-screenshot', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await response.json().catch(() => ({}))) as { error?: unknown };
  if (!response.ok) {
    throw new Error(
      extractApiErrorMessage(data.error, `Screenshot OCR failed (${response.status})`)
    );
  }

  return data as unknown as ScreenshotOcrResult;
}

export async function createShareableReport(
  card: Omit<ShareableReportCard, 'slug' | 'created_at'>
): Promise<ShareableReportCard> {
  const response = await fetch('/v1/reports', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(card),
  });

  const data = (await response.json().catch(() => ({}))) as { error?: unknown };
  if (!response.ok) {
    throw new Error(
      extractApiErrorMessage(data.error, `Could not create share link (${response.status})`)
    );
  }

  return data as unknown as ShareableReportCard;
}

export async function fetchShareableReport(slug: string): Promise<ShareableReportCard> {
  const response = await fetch(`/v1/reports/${encodeURIComponent(slug)}`);
  const data = (await response.json().catch(() => ({}))) as { error?: unknown };
  if (!response.ok) {
    throw new Error(
      extractApiErrorMessage(data.error, `Report not found (${response.status})`)
    );
  }
  return data as unknown as ShareableReportCard;
}

export async function submitHumanReviewFeedback(params: {
  input_mode: ClaimType;
  excerpt_preview: string;
  predicted_label: VerdictLabel;
  correct: boolean;
  notes: string;
}): Promise<ReviewQueueItem> {
  const response = await fetch('/v1/feedback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = (await response.json().catch(() => ({}))) as { error?: unknown };
  if (!response.ok) {
    throw new Error(
      extractApiErrorMessage(data.error, `Feedback submission failed (${response.status})`)
    );
  }
  return data as unknown as ReviewQueueItem;
}

export async function fetchHumanReviewQueue(): Promise<ReviewQueueItem[]> {
  const response = await fetch('/v1/feedback');
  if (!response.ok) return [];
  const data = (await response.json().catch(() => ({}))) as { items?: ReviewQueueItem[] };
  return Array.isArray(data.items) ? data.items : [];
}

export async function updateReviewItemStatus(
  id: string,
  status: 'open' | 'reviewed'
): Promise<ReviewQueueItem | null> {
  const response = await fetch(`/v1/feedback/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!response.ok) return null;
  return (await response.json().catch(() => null)) as ReviewQueueItem | null;
}
