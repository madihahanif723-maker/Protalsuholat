function normalizeOrigin(origin) {
  try {
    const parsed = new URL(origin);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.origin;
  } catch {
    return origin.replace(/\/+$/, '');
  }
  return origin.replace(/\/+$/, '');
}

export function getAllowedOrigins() {
  const configuredOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (process.env.NODE_ENV !== 'production') {
    configuredOrigins.push('http://localhost:5173', 'http://127.0.0.1:5173');
  }

  return [...new Set(configuredOrigins.map(normalizeOrigin))];
}
