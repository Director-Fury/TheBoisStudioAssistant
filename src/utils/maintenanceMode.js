export const MAINTENANCE_MODE_KEY = 'bot:maintenance_mode';
export const BOT_PRESENCE_STATUS_KEY = 'bot:presence_status';
export const BOT_PRESENCE_SETTINGS_KEY = 'bot:presence_settings';
export const MAINTENANCE_REPLY =
  'Sorry, The Bois Studio Maintainence is currently working on me. I will notify them when they are done';

const ALLOWED_PRESENCE_STATUSES = new Set(['online', 'idle', 'dnd', 'invisible']);
const ALLOWED_ACTIVITY_TYPES = new Set([0, 2, 3, 5]);
const MAX_ACTIVITY_NAME_LENGTH = 128;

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
}
