/**
 * Safely normalizes any API error field (string, { code, message } object such as
 * Vercel's 404/500 JSON payload, Error instance, or unknown value) into a plain string
 * so React components can never crash with Error #31 when rendering error states.
 */
export function extractApiErrorMessage(errField: unknown, fallback: string): string {
  if (typeof errField === 'string') {
    const trimmed = errField.trim();
    return trimmed.length > 0 ? trimmed : fallback;
  }

  if (errField instanceof Error && errField.message.trim().length > 0) {
    return errField.message.trim();
  }

  if (errField && typeof errField === 'object') {
    const record = errField as Record<string, unknown>;
    if (typeof record.message === 'string' && record.message.trim().length > 0) {
      return record.message.trim();
    }
    if (record.error !== undefined) {
      return extractApiErrorMessage(record.error, fallback);
    }
    if (typeof record.code === 'string' && record.code.trim().length > 0) {
      return `${fallback} (${record.code.trim()})`;
    }
  }

  return fallback;
}
