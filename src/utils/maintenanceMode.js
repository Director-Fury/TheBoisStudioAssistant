export const MAINTENANCE_MODE_KEY = 'bot:maintenance_mode';
export const BOT_PRESENCE_STATUS_KEY = 'bot:presence_status';
export const BOT_PRESENCE_SETTINGS_KEY = 'bot:presence_settings';
export const MAINTENANCE_DM_QUEUE_KEY = 'bot:maintenance_dm_queue';
export const MAINTENANCE_REPLY =
  'Sorry, The Bois Studio Maintainence is currently working on me. I will notify them when they are done';

const ALLOWED_PRESENCE_STATUSES = new Set(['online', 'idle', 'dnd', 'invisible']);
const ALLOWED_ACTIVITY_TYPES = new Set([0, 2, 3, 5]);
const MAX_ACTIVITY_NAME_LENGTH = 128;
const MAX_QUEUED_DMS = 500;

function applyPresence(client) {
  client.user.setPresence({
    ...client.config.bot.presence,
    status: client.maintenanceMode
      ? 'dnd'
      : client.botPresenceStatus ?? client.config.bot.presence.status,
    activities: client.botPresenceActivity
      ? [{ ...client.botPresenceActivity }]
      : client.config.bot.presence.activities,
  });
}

export async function restoreMaintenanceMode(client) {
  const storedSettings = await client.db.get(BOT_PRESENCE_SETTINGS_KEY, null);
  let storedStatus;
  let storedActivity = null;

  if (storedSettings === null) {
    storedStatus = await client.db.get(BOT_PRESENCE_STATUS_KEY, null);
  } else {
    if (!storedSettings || typeof storedSettings !== 'object' || Array.isArray(storedSettings)) {
      throw new Error('Stored bot presence settings are invalid.');
    }
    storedStatus = storedSettings.status;
    storedActivity = storedSettings.activity ?? null;
  }

  if (!ALLOWED_PRESENCE_STATUSES.has(storedStatus ?? client.config.bot.presence.status)) {
    throw new Error('Stored bot presence status is invalid.');
  }
  if (
    storedActivity !== null &&
    (
      typeof storedActivity !== 'object' ||
      typeof storedActivity.name !== 'string' ||
      !storedActivity.name.trim() ||
      storedActivity.name.length > MAX_ACTIVITY_NAME_LENGTH ||
      !ALLOWED_ACTIVITY_TYPES.has(storedActivity.type)
    )
  ) {
    throw new Error('Stored bot activity is invalid.');
  }

  client.botPresenceStatus = storedStatus ?? client.config.bot.presence.status;
  client.botPresenceActivity = storedActivity;

  const storedMode = await client.db.get(MAINTENANCE_MODE_KEY, false);
  const enabled = storedMode === true;

  client.maintenanceMode = enabled;
  applyPresence(client);
  return enabled;
}

export async function setBotPresenceStatus(client, status, activityOverride) {
  if (!ALLOWED_PRESENCE_STATUSES.has(status)) {
    throw new RangeError('Unsupported bot presence status.');
  }

  if (
    activityOverride !== undefined &&
    (
      !activityOverride ||
      typeof activityOverride.name !== 'string' ||
      !activityOverride.name.trim() ||
      activityOverride.name.length > MAX_ACTIVITY_NAME_LENGTH ||
      !ALLOWED_ACTIVITY_TYPES.has(activityOverride.type)
    )
  ) {
    throw new RangeError('Unsupported bot activity.');
  }

  const activity = activityOverride === undefined
    ? client.botPresenceActivity ?? null
    : activityOverride;
  await client.db.set(BOT_PRESENCE_SETTINGS_KEY, { status, activity });
  client.botPresenceStatus = status;
  client.botPresenceActivity = activity;
  applyPresence(client);
}

export async function setMaintenanceMode(client, enabled) {
  await client.db.set(MAINTENANCE_MODE_KEY, enabled);
  client.maintenanceMode = enabled;
  applyPresence(client);

  if (!enabled) {
    await flushMaintenanceDmQueue(client);
  }
}

export async function queueMaintenanceDm(client, message) {
  const channelId = client.config?.bot?.supportDmLogChannelId;
  if (!channelId) {
    return;
  }

  const queue = await client.db.get(MAINTENANCE_DM_QUEUE_KEY, []);
  if (!Array.isArray(queue)) {
    throw new Error('Stored maintenance DM queue is invalid.');
  }
  if (queue.length >= MAX_QUEUED_DMS) {
    throw new Error('Maintenance DM queue is full.');
  }

  const attachments = [...message.attachments.values()].map(attachment => attachment.url);
  queue.push({
    authorId: message.author.id,
    authorTag: message.author.tag,
    createdTimestamp: message.createdTimestamp,
    body: message.content || '(No text content)',
    attachments,
  });
  await client.db.set(MAINTENANCE_DM_QUEUE_KEY, queue);
}

export async function flushMaintenanceDmQueue(client) {
  const channelId = client.config?.bot?.supportDmLogChannelId;
  if (!channelId) {
    return 0;
  }

  const queue = await client.db.get(MAINTENANCE_DM_QUEUE_KEY, []);
  if (!Array.isArray(queue)) {
    throw new Error('Stored maintenance DM queue is invalid.');
  }

  const channel = await client.channels.fetch(channelId);
  if (!channel?.guild || !channel.isTextBased() || typeof channel.send !== 'function') {
    throw new Error(`Support DM log destination ${channelId} is not a sendable server text channel.`);
  }

  let flushed = 0;
  for (const queuedDm of queue) {
    const timestamp = Math.floor((queuedDm.createdTimestamp || Date.now()) / 1000);
    const attachments = Array.isArray(queuedDm.attachments)
      ? queuedDm.attachments.filter(Boolean).join('\n')
      : '';
    const logContent = [
      '**Incoming bot DM**',
      `**From:** ${queuedDm.authorTag} (\`${queuedDm.authorId}\`)`,
      `**Received:** <t:${timestamp}:F>`,
      '',
      queuedDm.body || '(No text content)',
      attachments ? `\n**Attachments:**\n${attachments}` : '',
    ].filter(Boolean).join('\n').slice(0, 1900);

    await channel.send({
      content: logContent,
      allowedMentions: { parse: [] },
    });
    flushed += 1;
    await client.db.set(MAINTENANCE_DM_QUEUE_KEY, queue.slice(flushed));
  }

  await client.db.set(MAINTENANCE_DM_QUEUE_KEY, []);
  return flushed;
}
