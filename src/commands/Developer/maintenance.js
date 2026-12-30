import { SlashCommandBuilder } from 'discord.js';
import { setMaintenanceMode } from '../../utils/maintenanceMode.js';

function isOwner(interaction, client) {
  return (client.config?.bot?.commands?.owners || []).includes(interaction.user.id);
}

export default {
  data: new SlashCommandBuilder()
    .setName('maintenance')
    .setDescription('Enable or disable maintenance mode')
    .addStringOption(option => option
      .setName('mode')
      .setDescription('Maintenance mode')
      .setRequired(true)
      .addChoices(
        { name: 'Enable', value: 'enable' },
        { name: 'Disable', value: 'disable' }
      )),

  async execute(interaction, _config, client) {
    if (!isOwner(interaction, client)) {
      await interaction.reply({ content: 'Only developers in OWNER_IDS can use this command.', ephemeral: true });
      return;
    }

    await interaction.deferReply();
    const enabled = interaction.options.getString('mode') === 'enable';
    await setMaintenanceMode(client, enabled);
    await interaction.editReply(`Maintenance mode ${enabled ? 'enabled' : 'disabled'}.`);
  },
};
