export function isLoopbackUrl(value) {
  if (!value) return false;
  try {
    const hostname = new URL(value, window.location.origin).hostname.replace(/^\[|\]$/g, '');
    return hostname === 'localhost'
      || hostname.endsWith('.localhost')
      || hostname === '::1'
      || /^127(?:\.\d{1,3}){3}$/.test(hostname);
  } catch {
    return false;
  }
}
