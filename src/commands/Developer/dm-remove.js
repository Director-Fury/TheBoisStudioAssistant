import { SlashCommandBuilder } from 'discord.js';

function isOwner(interaction, client) {
  return (client.config?.bot?.commands?.owners || []).includes(interaction.user.id);
}

export default {
  data: new SlashCommandBuilder()
    .setName('dm-remove')
    .setDescription('Remove bot-authored direct messages')
    .addStringOption(option => option.setName('user_id').setDescription('User ID').setRequired(true))
    .addBooleanOption(option => option.setName('confirm').setDescription('Confirm deletion').setRequired(true)),

  async execute(interaction, _config, client) {
    if (!isOwner(interaction, client)) {
      await interaction.reply({ content: 'Only developers in OWNER_IDS can use this command.', ephemeral: true });
      return;
    }

    await interaction.deferReply();
    const userId = interaction.options.getString('user_id');
    const confirm = interaction.options.getBoolean('confirm');
    if (!confirm) {
      await interaction.editReply('Deletion not confirmed.');
      return;
    }

    const user = await client.users.fetch(userId);
    const dm = await user.createDM();
    let before;
    let deleted = 0;
    const fetchedPages = [];

    while (true) {
      const options = { limit: 100, ...(before ? { before } : {}) };
      fetchedPages.push(options);
      const page = await dm.messages.fetch(options);
      if (!page || page.size === 0) break;

      for (const message of page.values()) {
        if (message.author.id === client.user.id) {
          await message.delete();
          deleted += 1;
        }
      }

      before = page.last()?.id;
      if (!before) break;
    }

    await interaction.editReply(`Deleted ${deleted} bot-authored message${deleted === 1 ? '' : 's'} from the DM.`);
  },
};
