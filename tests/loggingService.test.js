import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getLoggingStatus,
  setLoggingEnabled,
  toggleEventLogging,
} from '../src/services/loggingService.js';

test('logging dashboard settings remain usable when database writes fail', async () => {
  const client = {
    db: {
      get: async () => ({}),
      set: async () => false,
    },
  };

  await setLoggingEnabled(client, 'runtime-fallback-guild', true);
  await toggleEventLogging(
    client,
    'runtime-fallback-guild',
    'moderation.ban',
    false,
  );

  const status = await getLoggingStatus(client, 'runtime-fallback-guild');
  assert.equal(status.enabled, true);
  assert.equal(status.enabledEvents['moderation.ban'], false);
});
