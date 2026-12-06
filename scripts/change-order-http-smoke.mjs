import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import postgres from 'postgres';
import { checked, localUrl, syntheticUser } from './local-auth.mjs';

const db = postgres(localUrl(process.env.DB_URL, 'postgresql:', '54322'), { max: 1 });
const demoOrg = 'd0000000-0000-0000-0000-000000000001';
const actorOrg = randomUUID();

async function seed(org) {
  const engagement = randomUUID();
  const order = randomUUID();
  await db`select public.append_event(
    ${org}::uuid, 'engagement', ${engagement}::uuid, 'engagement.created',
    ${db.json({ name: 'Synthetic HTTP fixture', client: 'Synthetic client', fee_model: 'tm', fee_amount: 1000, planned_cost: 0, planned_hours: 10 })}::jsonb,
    'human', 'local-ci-fixture'
  )`;
  await db`select public.append_event(
    ${org}::uuid, 'change_order', ${order}::uuid, 'change_order.requested',
    ${db.json({ engagement_id: engagement, description: 'Synthetic HTTP approval', est_hours: 2, est_fee: 500 })}::jsonb,
    'human', 'local-ci-fixture'
  )`;
  return { org, engagement, order };
}

function decision(fixture) {
  return {
    p_org: fixture.org, p_change_order_id: fixture.order, p_decision: 'approve',
    p_approved_hours: 2, p_approved_fee: 500, p_idempotency_key: randomUUID(),
  };
}

async function persisted(fixture) {
  return db`
    select seq, event_id, hash, actor_id from public.events
    where org_id = ${fixture.org}::uuid and stream_id = ${fixture.order}::uuid
      and event_type = 'change_order.decided'
  `;
}

try {
  const real = await syntheticUser({ org_id: actorOrg, demo_mode: false });
  const demo = await syntheticUser({ org_id: demoOrg, demo_mode: true });
  assert.equal(real.claims.org_id, actorOrg);
  assert.equal(real.claims.demo_mode, false);
  assert.equal(demo.claims.org_id, demoOrg);
  assert.equal(demo.claims.demo_mode, true);

  const ownerFixture = await seed(actorOrg);
  const demoFixture = await seed(demoOrg);
  const command = decision(ownerFixture);
  const receipt = checked(await real.client.rpc('decide_change_order_with_receipt', command), 'authenticated approval RPC');
  const replay = checked(await real.client.rpc('decide_change_order_with_receipt', command), 'identical replay RPC');
  assert.deepEqual(replay, receipt);
  assert.equal(receipt.event_type, 'change_order.decided');
  assert.equal(receipt.stream_type, 'change_order');
  assert.equal(receipt.stream_id, ownerFixture.order);
  const ownerEvents = await persisted(ownerFixture);
  assert.equal(ownerEvents.length, 1);
  assert.equal(receipt.event_id, ownerEvents[0].event_id);
  assert.equal(receipt.hash, ownerEvents[0].hash);
  assert.equal(Number(receipt.seq), Number(ownerEvents[0].seq));
  assert.equal(ownerEvents[0].actor_id, real.id);

  const ownRows = checked(await demo.client.from('proj_engagements').select('org_id').eq('org_id', demoOrg).limit(1), 'read demo projection');
  assert.deepEqual(ownRows, [{ org_id: demoOrg }]);
  const foreign = checked(await demo.client.from('proj_engagements').select('org_id').eq('org_id', actorOrg).limit(1), 'demo foreign workspace filter');
  assert.deepEqual(foreign, []);
  const rejected = await demo.client.rpc('decide_change_order_with_receipt', decision(demoFixture));
  assert.equal(rejected.error?.code, '42501');
  assert.match(rejected.error?.message ?? '', /demo workspace is read-only/i);
  assert.equal((await persisted(demoFixture)).length, 0);
  console.log('Local Auth/PostgREST: tenant receipt + replay, demo own-read, foreign-read filtered, demo approval rejected with zero effects.');
} finally {
  await db.end();
}
