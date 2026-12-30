import test from 'node:test';
import assert from 'node:assert/strict';

import {
  MAINTENANCE_DM_QUEUE_KEY,
  flushMaintenanceDmQueue,
  queueMaintenanceDm,
  setMaintenanceMode,
} from '../src/utils/maintenanceMode.js';

test('maintenance queues DMs and flushes them after maintenance is disabled', async () => {
  const stored = new Map();
  const sent = [];
  const client = {
    config: {
      bot: {
        supportDmLogChannelId: 'channel-1',
        presence: { status: 'online', activities: [{ name: 'Jarvis', type: 1 }] },
      },
    },
    user: { setPresence() {} },
    db: {
      async get(key, fallback) {
        return stored.has(key) ? stored.get(key) : fallback;
      },
      async set(key, value) {
        stored.set(key, value);
      },
    },
    channels: {
      async fetch() {
        return {
          guild: {},
          isTextBased: () => true,
          async send(message) {
            sent.push(message);
          },
        };
      },
    },
    maintenanceMode: true,
  };

  const message = {
    author: { id: 'user-1', tag: 'TestUser' },
    createdTimestamp: 1700000000000,
    content: 'Please help',
    attachments: new Map(),
  };

  await queueMaintenanceDm(client, message);
  assert.equal(stored.get(MAINTENANCE_DM_QUEUE_KEY).length, 1);
  assert.equal(sent.length, 0);

  await setMaintenanceMode(client, false);
  assert.equal(sent.length, 1);
  assert.match(sent[0].content, /Please help/);
  assert.deepEqual(stored.get(MAINTENANCE_DM_QUEUE_KEY), []);
});

test('maintenance queue flush leaves queued items when forwarding fails', async () => {
  const stored = new Map([
    [MAINTENANCE_DM_QUEUE_KEY, [{
      authorId: 'user-1',
      authorTag: 'TestUser',
      createdTimestamp: 1700000000000,
      body: 'Queued',
      attachments: [],
    }]],
  ]);
  const client = {
    config: { bot: { supportDmLogChannelId: 'channel-1' } },
    db: {
      async get(key, fallback) {
        return stored.has(key) ? stored.get(key) : fallback;
      },
      async set(key, value) {
        stored.set(key, value);
      },
    },
    channels: {
      async fetch() {
        throw new Error('channel unavailable');
      },
    },
  };

  await assert.rejects(
    () => flushMaintenanceDmQueue(client),
    /channel unavailable/
  );
  assert.equal(stored.get(MAINTENANCE_DM_QUEUE_KEY).length, 1);
});
