type HeaderBag = Record<string, unknown> & { get?: (name: string) => unknown };
type ServiceError = { status?: number; statusCode?: number; headers?: HeaderBag; response?: { headers?: HeaderBag } };

export function publicErrorStatus(error: unknown) {
  const value = error as ServiceError;
  const status = Number(value?.statusCode ?? value?.status);
  if (status === 400 || status === 422) return status;
  if ([408, 429, 502, 503, 504].includes(status)) return status;
  return 502;
}

export function publicRetryAfter(error: unknown) {
  const value = error as ServiceError;
  const bags = [value?.headers, value?.response?.headers].filter((item): item is HeaderBag => Boolean(item));
  for (const bag of bags) {
    const raw = bag.get?.("retry-after") ?? Object.entries(bag).find(([key]) => key.toLowerCase() === "retry-after")?.[1];
    if (typeof raw !== "string" && typeof raw !== "number") continue;
    const header = String(raw).trim();
    if (/^\d{1,6}$/u.test(header) || (!/[\r\n]/u.test(header) && Number.isFinite(Date.parse(header)))) return header;
  }
  return undefined;
}

export function publicProviderMessage(error: unknown) {
  const value = error as { status?: number; statusCode?: number };
  const status = Number(value?.statusCode ?? value?.status);
  if (status === 402) return "Sarvam account has no available credits. Check the account balance.";
  if (status === 403 || status === 401) return "Sarvam rejected the server API key. Check SARVAM_API_KEY.";
  if (status === 429) return "Sarvam is rate limiting requests. Wait briefly and retry.";
  if (status === 408 || status === 504) return "Sarvam took too long to respond. Your text and recording are still available to retry.";
  return "Sarvam could not complete this request. Please retry in a moment.";
}
