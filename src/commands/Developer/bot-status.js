import { SlashCommandBuilder } from 'discord.js';
import { setBotPresenceStatus } from '../../utils/maintenanceMode.js';

const STATUS_LABELS = { online: 'Online', idle: 'Idle', dnd: 'Do Not Disturb', invisible: 'Invisible' };
const ACTIVITY_TYPES = { playing: 0, listening: 2, watching: 3, competing: 5 };
const ACTIVITY_LABELS = { playing: 'Playing', listening: 'Listening', watching: 'Watching', competing: 'Competing' };

function isOwner(interaction, client) {
  return (client.config?.bot?.commands?.owners || []).includes(interaction.user.id);
}

export default {
  data: new SlashCommandBuilder()
    .setName('bot-status')
    .setDescription('Update bot presence')
    .addStringOption(option => option.setName('status').setDescription('Status').setRequired(true))
    .addStringOption(option => option.setName('activity_type').setDescription('Activity type'))
    .addStringOption(option => option.setName('activity_message').setDescription('Activity text')),

  async execute(interaction, _config, client) {
    if (!isOwner(interaction, client)) {
      await interaction.reply({ content: 'Only developers in OWNER_IDS can use this command.', ephemeral: true });
      return;
    }

    await interaction.deferReply();
    const status = interaction.options.getString('status');
    const activityType = interaction.options.getString('activity_type');
    const activityMessage = interaction.options.getString('activity_message');
    const activity = activityType && activityMessage
      ? { name: activityMessage, type: ACTIVITY_TYPES[activityType] }
      : undefined;

    await setBotPresenceStatus(client, status, activity);
    await interaction.editReply(
      `${STATUS_LABELS[status] || status}${activity ? ` - ${ACTIVITY_LABELS[activityType] || activityType} ${activity.name}` : ''}`
    );
  },
};
