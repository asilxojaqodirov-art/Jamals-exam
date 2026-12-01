// Staging-only token issuer. Requires LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET
// in the Supabase Edge Function environment; GitHub Actions secrets are NOT inherited here.
const staging = 'https://uapviogjpcxhotqfayvj.supabase.co';
const reply = (status: number, payload: object) => new Response(JSON.stringify(payload), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': '*',
    'access-control-allow-headers': 'authorization,apikey,content-type' },
});
function base64url(bytes: Uint8Array): string {
  let out = ''; for (const byte of bytes) out += String.fromCharCode(byte);
  return btoa(out).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}
async function token(key: string, secret: string, room: string, identity: string, student: boolean): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(new TextEncoder().encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const body = base64url(new TextEncoder().encode(JSON.stringify({ iss: key, sub: identity,
    iat: now, nbf: now, exp: now + 600, jti: crypto.randomUUID(),
    video: { roomJoin: true, room, canPublish: student, canSubscribe: !student,
      canPublishData: false, canUpdateOwnMetadata: false },
  })));
  const data = `${header}.${body}`;
  const hmac = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return `${data}.${base64url(new Uint8Array(await crypto.subtle.sign('HMAC', hmac, new TextEncoder().encode(data))))}`;
}
Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,apikey,content-type' } });
  if (request.method !== 'POST') return reply(405, { error: 'METHOD_NOT_ALLOWED' });
  const url = Deno.env.get('SUPABASE_URL')?.replace(/\/$/, '');
  if (url !== staging) return reply(503, { error: 'STAGING_ONLY' });
  const lkUrl = Deno.env.get('LIVEKIT_URL');
  const key = Deno.env.get('LIVEKIT_API_KEY');
  const secret = Deno.env.get('LIVEKIT_API_SECRET');
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const anon = Deno.env.get('SUPABASE_ANON_KEY');
  if (!lkUrl || !key || !secret || !service || !anon || !/^wss:\/\//.test(lkUrl))
    return reply(503, { error: 'NOT_CONFIGURED' });
  try {
    const body = await request.json();
    let room: string; let identity: string; let student = false;
    if (typeof body.attempt_token === 'string' && /^[a-f0-9]{64}$/.test(body.attempt_token)) {
      // SECURITY DEFINER lookup returns only an active, recently heartbeating attempt's ID.
      const response = await fetch(`${staging}/rest/v1/rpc/jamals_media_identity`, {
        method: 'POST', headers: { 'content-type': 'application/json', apikey: anon, authorization: `Bearer ${anon}` },
        body: JSON.stringify({ p_token: body.attempt_token }),
      });
      if (!response.ok) return reply(403, { error: 'INVALID_ATTEMPT' });
      const attempt = await response.json();
      if (!/^[a-f0-9-]{36}$/.test(attempt.attempt_id) || attempt.status !== 'in_progress') return reply(403, { error: 'INVALID_ATTEMPT' });
      room = attempt.attempt_id; identity = `student-${room}`; student = true;
    } else if (typeof body.attempt_id === 'string' && /^[a-f0-9-]{36}$/.test(body.attempt_id)) {
      const bearer = request.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
      if (!bearer) return reply(401, { error: 'AUTH_REQUIRED' });
      const userResponse = await fetch(`${staging}/auth/v1/user`, { headers: { apikey: anon, authorization: `Bearer ${bearer}` } });
      if (!userResponse.ok) return reply(403, { error: 'STAFF_ONLY' });
      const user = await userResponse.json();
      if (!/^[a-f0-9-]{36}$/.test(user.id || '')) return reply(403, { error: 'STAFF_ONLY' });
      const staffResponse = await fetch(`${staging}/rest/v1/jamals_staff?user_id=eq.${encodeURIComponent(user.id)}&select=role`, {
        headers: { apikey: service, authorization: `Bearer ${service}` },
      });
      if (!staffResponse.ok) return reply(503, { error: 'STAFF_LOOKUP_FAILED' });
      const staff = await staffResponse.json();
      if (!Array.isArray(staff) || !['Admin', 'Proctor'].includes(staff[0]?.role)) return reply(403, { error: 'STAFF_ONLY' });
      room = body.attempt_id; identity = `staff-${user.id}-${crypto.randomUUID()}`;
    } else return reply(400, { error: 'INVALID_REQUEST' });
    return reply(200, { url: lkUrl, token: await token(key, secret, room, identity, student), room });
  } catch { return reply(400, { error: 'INVALID_REQUEST' }); }
});
