/**
 * Append every cookie set by an upstream fetch response.
 * Fetch's Headers#append preserves multiple Set-Cookie values without combining
 * them with commas, which would corrupt Expires attributes.
 */
export function appendSetCookies(target: Headers, upstream: Headers): void {
  for (const cookie of upstream.getSetCookie()) {
    target.append("set-cookie", cookie);
  }
}
