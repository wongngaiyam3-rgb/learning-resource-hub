const origin = 'https://wongngaiyam3-rgb.github.io';
const allowedActions = new Set([
  'status', 'student_read', 'save_times', 'reset_records', 'save_inquiry', 'save_inquiry_step', 'save_time', 'save_photo',
  'login', 'logout', 'list', 'gate', 'photo'
]);
const maxBody = 1620000;
const responseHeaders = {
  'access-control-allow-origin': origin,
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type, apikey',
  'cache-control': 'no-store',
  'content-type': 'application/json; charset=utf-8',
  'x-content-type-options': 'nosniff',
  vary: 'Origin'
};

function response(status: number, body?: unknown) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status, headers: responseHeaders
  });
}

Deno.serve(async request => {
  const requesterOrigin = request.headers.get('origin');
  if (requesterOrigin && requesterOrigin !== origin) {
    return response(403, { error: 'origin' });
  }
  if (request.method === 'OPTIONS') return response(204);
  if (request.method !== 'POST') return response(405, { error: 'method' });
  if (Number(request.headers.get('content-length')) > maxBody) {
    return response(413, { error: 'size' });
  }

  let input;
  try {
    const body = await request.text();
    if (body.length > maxBody) return response(413, { error: 'size' });
    input = JSON.parse(body);
  } catch {
    return response(400, { error: 'invalid' });
  }
  if (!input || !allowedActions.has(input.action) || typeof input.data !== 'object' || !input.data) {
    return response(400, { error: 'invalid' });
  }
  if (typeof input.data.room !== 'string' || !/^[0-9a-f]{40}$/.test(input.data.room)) {
    return response(200, { error: 'room' });
  }

  const project = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!project || !key) return response(503, { error: 'unavailable' });
  try {
    const result = await fetch(project + '/rest/v1/rpc/sugar_cube_lab_v1', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        apikey: key,
        authorization: 'Bearer ' + key
      },
      body: JSON.stringify({ action: input.action, data: input.data }),
      signal: AbortSignal.timeout(12000)
    });
    if (!result.ok) return response(502, { error: 'backend' });
    return response(200, await result.json());
  } catch {
    return response(502, { error: 'backend' });
  }
});
