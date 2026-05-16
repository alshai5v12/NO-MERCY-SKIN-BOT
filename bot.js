const { Client, GatewayIntentBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, Events, EmbedBuilder, PermissionsBitField } = require('discord.js');

const TOKEN = process.env.TOKEN;
const REQUEST_CHANNEL_ID = '1505000289055277107';
const STAFF_ROLE_ID = '1497139654120702023';

const STEAM_REGEX = /steamcommunity\.com\/sharedfiles\/filedetails\/\?id=(\d+)/i;

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

client.once(Events.ClientReady, () => {
  console.log(`NO MERCY Skin Bot online as ${client.user.tag}`);
});

client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot) return;
  if (message.channel.id !== REQUEST_CHANNEL_ID) return;

  const match = message.content.match(STEAM_REGEX);
  if (!match) return;

  const skinId = match[1];

  const embed = new EmbedBuilder()
    .setColor(0xff0000)
    .setTitle('Workshop Skin Request')
    .setDescription(`${skinId} has been added for review and is pending approval by the team.`)
    .addFields(
      { name: 'Requested By', value: `${message.author}`, inline: true },
      { name: 'Skin ID', value: skinId, inline: true },
      { name: 'Workshop Link', value: `https://steamcommunity.com/sharedfiles/filedetails/?id=${skinId}` }
    )
    .setTimestamp();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`accept_${skinId}_${message.author.id}`)
      .setLabel('Accept')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(`reject_${skinId}_${message.author.id}`)
      .setLabel('Reject')
      .setStyle(ButtonStyle.Danger)
  );

  await message.reply({ embeds: [embed], components: [row] });
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isButton()) return;

  const isStaff =
    interaction.member.roles.cache.has(STAFF_ROLE_ID) ||
    interaction.member.permissions.has(PermissionsBitField.Flags.Administrator);

  if (!isStaff) {
    return interaction.reply({
      content: 'Only staff can use this button.',
      ephemeral: true
    });
  }

  const [action, skinId, requesterId] = interaction.customId.split('_');

  const accepted = action === 'accept';
  const status = accepted ? 'ACCEPTED' : 'REJECTED';

  const embed = EmbedBuilder.from(interaction.message.embeds[0])
    .setColor(accepted ? 0x00ff88 : 0xff0000)
    .setDescription(`${skinId} has been ${status} by ${interaction.user}.`);

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('accepted_disabled')
      .setLabel(accepted ? 'Accepted' : 'Accept')
      .setStyle(ButtonStyle.Success)
      .setDisabled(true),
    new ButtonBuilder()
      .setCustomId('rejected_disabled')
      .setLabel(!accepted ? 'Rejected' : 'Reject')
      .setStyle(ButtonStyle.Danger)
      .setDisabled(true)
  );

  await interaction.update({ embeds: [embed], components: [row] });

  try {
    const user = await interaction.client.users.fetch(requesterId);
    await user.send(`Your workshop skin request ${skinId} was ${status} by the NO MERCY team.`);
  } catch {}
});

client.login(TOKEN);