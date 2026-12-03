/**
 * Adds the Cloudflare Web Analytics beacon (https://developers.cloudflare.com/web-analytics/).
 * An empty token loads nothing. Returns true when the script was added.
 */
export function loadAnalytics(token, doc = document) {
  const value = String(token || '').trim();
  if (!/^[\w-]+$/.test(value)) return false;
  const script = doc.createElement('script');
  script.defer = true;
  script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  script.setAttribute('data-cf-beacon', JSON.stringify({ token: value }));
  doc.body.append(script);
  return true;
}
