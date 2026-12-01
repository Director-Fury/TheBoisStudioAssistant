import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import { isConfiguredBotOwner } from '../../utils/isBotOwner.js';
import { setBotPresenceStatus } from '../../utils/maintenanceMode.js';
import { logger } from '../../utils/logger.js';

const statusLabels = {
  online: 'Online',
  idle: 'Idle',
  dnd: 'Do Not Disturb',
  invisible: 'Invisible',
};

const activityTypes = {
  playing: { label: 'Playing', type: 0 },
  listening: { label: 'Listening to', type: 2 },
  watching: { label: 'Watching', type: 3 },
  competing: { label: 'Competing in', type: 5 },
};

export default {
  data: new SlashCommandBuilder()
    .setName('bot-status')
    .setDescription('Change the bot presence status.')
    .addStringOption(option =>
      option
        .setName('status')
        .setDescription('The presence status to set.')
        .addChoices(
          { name: 'Online', value: 'online' },
          { name: 'Idle', value: 'idle' },
          { name: 'Do Not Disturb', value: 'dnd' },
          { name: 'Invisible', value: 'invisible' },
        )
        .setRequired(true),
    )
    .addStringOption(option =>
      option
        .setName('activity_type')
        .setDescription('Optional activity type. Set this together with activity_message.')
        .addChoices(
          { name: 'Playing', value: 'playing' },
          { name: 'Listening to', value: 'listening' },
          { name: 'Watching', value: 'watching' },
          { name: 'Competing in', value: 'competing' },
        ),
    )
    .addStringOption(option =>
      option
        .setName('activity_message')
        .setDescription('Text shown after the activity type, such as The Bois Studio.')
        .setMinLength(1)
        .setMaxLength(128),
    )
    .setDMPermission(false),
  category: 'Developer',

  async execute(interaction, _guildConfig, client) {
    if (!isConfiguredBotOwner(interaction, client)) {
      return interaction.reply({
        content: 'Only developers listed in OWNER_IDS can use this command.',
        flags: MessageFlags.Ephemeral,
      });
    }

    const status = interaction.options.getString('status', true);
    const activityType = interaction.options.getString('activity_type');
    const activityMessage = interaction.options.getString('activity_message')?.trim();
    if (Boolean(activityType) !== Boolean(activityMessage)) {
      return interaction.reply({
        content: 'Set both activity_type and activity_message, or leave both empty.',
        flags: MessageFlags.Ephemeral,
      });
    }
    if (activityMessage !== undefined && !activityMessage) {
      return interaction.reply({
        content: 'The activity message cannot be blank.',
        flags: MessageFlags.Ephemeral,
      });
    }

    const activity = activityType
      ? { name: activityMessage, type: activityTypes[activityType].type }
      : undefined;
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    try {
      await setBotPresenceStatus(client, status, activity);
      const maintenanceNote = client.maintenanceMode
        ? ' Maintenance mode is active, so Discord will continue showing Do Not Disturb.'
        : '';
      const activityNote = activity
        ? ` Activity set to ${activityTypes[activityType].label} ${activityMessage}.`
        : '';
      return interaction.editReply(
        `Bot presence saved as ${statusLabels[status]}.${activityNote}${maintenanceNote}`,
      );
    } catch (error) {
      logger.error('Failed to update bot presence status:', error);
      return interaction.editReply('Could not update the bot status. Check the bot logs for details.');
    }
  },
};
