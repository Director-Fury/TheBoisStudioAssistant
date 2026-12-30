import { EmbedBuilder, SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

function isOwner(interaction, client) {
  return (client.config?.bot?.commands?.owners || []).includes(interaction.user.id);
}

export default {
  data: new SlashCommandBuilder()
    .setName('security-check')
    .setDescription('Report selected server security risks'),

  async execute(interaction, _config, client) {
    if (!isOwner(interaction, client)) {
      await interaction.reply({ content: 'Only developers can use this command.', ephemeral: true });
      return;
    }
    if (!interaction.guild) {
      await interaction.reply({ content: 'Security check is only available in a server.', ephemeral: true });
      return;
    }

    await interaction.deferReply();
    const guild = interaction.guild;
    const findings = [];
    if (guild.mfaLevel !== 1) findings.push('Moderator MFA is not required');
    if (guild.verificationLevel < 2) findings.push('Server verification is set to Low');
    if (guild.explicitContentFilter < 2) findings.push('explicit media filter is disabled');

    const elevated = [];
    const elevatedPermissions = [
      [PermissionFlagsBits.Administrator, 'Administrator'],
      [PermissionFlagsBits.ManageRoles, 'Manage Roles'],
      [PermissionFlagsBits.ManageChannels, 'Manage Channels'],
      [PermissionFlagsBits.ManageGuild, 'Manage Server'],
    ];
    const everyone = guild.roles.everyone;
    const everyoneElevated = elevatedPermissions
      .filter(([permission]) => everyone.permissions.has(permission))
      .map(([, name]) => name);
    if (everyoneElevated.length) {
      findings.push(`@everyone has elevated permissions: ${everyoneElevated.join(', ')}`);
    }

    const botPermissions = guild.members.me.permissions;
    if (botPermissions.has(PermissionFlagsBits.Administrator)) {
      findings.push('The bot has Administrator permission');
    }

    for (const role of guild.roles.cache.values()) {
      if (role.id === guild.id || !elevatedPermissions.some(([permission]) => role.permissions.has(permission))) continue;
      const names = elevatedPermissions
        .filter(([permission]) => role.permissions.has(permission))
        .map(([, name]) => name);
      elevated.push(`${role.name}: ${names.join(', ')}`);
    }
    if (elevated.length) findings.push(`${elevated.length} other role(s) have elevated permissions`);

    const embed = new EmbedBuilder()
      .setTitle(`Security check: ${guild.name}`)
      .addFields(
        { name: `Findings (${findings.length})`, value: findings.length ? findings.join('\n') : 'No issues found by these checks.' },
        { name: 'Other roles with elevated permissions', value: elevated.length ? elevated.join('\n') : 'None' }
      )
      .setColor(findings.length ? 0xED4245 : 0x57F287);

    await interaction.editReply({ embeds: [embed], allowedMentions: { parse: [] } });
  },
};
