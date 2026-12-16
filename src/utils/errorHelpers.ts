export function extractApiErrorMessage(
  err: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  if (!err || typeof err !== 'object') {
    return fallback;
  }

  // RTK Query FetchBaseQueryError shape: { status, data }
  const maybeError = err as { data?: unknown; message?: string };
  const data = maybeError.data;

  if (typeof data === 'string' && data.trim()) {
    return data;
  }

  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>;
    if (typeof record.detail === 'string') return record.detail;
    if (typeof record.error === 'string') return record.error;

    const parts = Object.entries(record).map(([key, val]) => {
      const msg = Array.isArray(val) ? val.join(', ') : String(val);
      return key === 'non_field_errors' ? msg : `${key}: ${msg}`;
    });
    if (parts.length > 0) return parts.join(' | ');
  }

  if (typeof maybeError.message === 'string' && maybeError.message.trim()) {
    return maybeError.message;
  }

  return fallback;
}
