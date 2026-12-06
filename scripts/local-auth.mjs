import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

export function localUrl(raw, protocol, port) {
  assert.ok(raw, 'Run against the isolated local Supabase CLI environment.');
  const url = new URL(raw);
  assert.equal(url.protocol, protocol);
  assert.ok(['127.0.0.1', 'localhost'].includes(url.hostname), 'Hosted endpoints are not allowed');
  assert.equal(url.port, port);
  return url.toString();
}
const endpoint = localUrl(process.env.API_URL, 'http:', '54321');
const anonKey = process.env.ANON_KEY;
const serviceKey = process.env.SERVICE_ROLE_KEY;
assert.ok(anonKey && serviceKey, 'Local CLI keys are required.');
const options = { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } };
const admin = createClient(endpoint, serviceKey, options);
export const anonymous = () => createClient(endpoint, anonKey, options);

export function checked({ data, error }, what) {
  assert.equal(error, null, what + (error?.message ? ': ' + error.message : ''));
  return data;
}

export async function syntheticUser(app_metadata = {}) {
  const email = 'e2e-' + randomUUID() + '@example.com';
  const password = 'Synthetic!a7' + randomUUID();
  const { user } = checked(await admin.auth.admin.createUser({ email, password, email_confirm: true, app_metadata }), 'create synthetic user');
  const client = anonymous();
  const { session } = checked(await client.auth.signInWithPassword({ email, password }), 'synthetic password sign-in');
  assert.ok(session?.access_token, 'Auth did not issue a session');
  const validated = checked(await client.auth.getUser(), 'verify signed-in user');
  assert.equal(validated.user.id, user.id);
  return { client, id: user.id, claims: JSON.parse(Buffer.from(session.access_token.split('.')[1], 'base64url').toString('utf8')) };
}
