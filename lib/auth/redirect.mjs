// Only same-site paths may be used as a post-login destination.
export function safeNext(value) {
  if (typeof value !== 'string' || !value.startsWith('/')) return '/admin';
  // Reject protocol-relative URLs and backslash or control-character tricks.
  if (value.startsWith('//') || /[\\\u0000-\u001f]/.test(value)) return '/admin';
  return value;
}
