
require('dotenv').config();
const { Client, GatewayIntentBits, PermissionsBitField, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, WebhookClient, SlashCommandBuilder, REST, Routes, AttachmentBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

const BOT_OWNER_ID = process.env.BOT_OWNER_ID; // Add this to your .env file

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.GuildMembers
    ]
});

// Store data
let reactionRoles = {};
let webhooks = {};
let userProfiles = {};

// Check if user is bot owner
function isBotOwner(userId) {
    return userId === BOT_OWNER_ID;
}

// Load data from files
function loadData() {
    try {
        if (fs.existsSync('reaction-roles.json')) {
            reactionRoles = JSON.parse(fs.readFileSync('reaction-roles.json', 'utf8'));
        }
        if (fs.existsSync('webhooks.json')) {
            webhooks = JSON.parse(fs.readFileSync('webhooks.json', 'utf8'));
        }
        if (fs.existsSync('userdata.json')) {
            userProfiles = JSON.parse(fs.readFileSync('userdata.json', 'utf8'));
        }
    } catch (error) {
        console.error('Error loading data:', error);
    }
}

// Save data to files
function saveData() {
    try {
        fs.writeFileSync('reaction-roles.json', JSON.stringify(reactionRoles, null, 2));
        fs.writeFileSync('webhooks.json', JSON.stringify(webhooks, null, 2));
        fs.writeFileSync('userdata.json', JSON.stringify(userProfiles, null, 2));
    } catch (error) {
        console.error('Error saving data:', error);
    }
}

// Slash commands
const commands = [
    new SlashCommandBuilder()
        .setName('say')
        .setDescription('Send a message with optional files, images, videos')
        .addStringOption(option =>
            option.setName('message')
                .setDescription('The message to send')
                .setRequired(false))
        .addAttachmentOption(option =>
            option.setName('attachment')
                .setDescription('File, image, or video to send')
                .setRequired(false))
        .addChannelOption(option =>
            option.setName('channel')
                .setDescription('Channel to send the message to')
                .setRequired(false))
        .addBooleanOption(option =>
            option.setName('webhook')
                .setDescription('Send using webhook')),

    new SlashCommandBuilder()
        .setName('embed')
        .setDescription('Send a customized embed message')
        .addStringOption(option =>
            option.setName('title')
                .setDescription('Embed title')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('description')
                .setDescription('Embed description')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('color')
                .setDescription('Embed color (hex code like #FF0000)')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('footer')
                .setDescription('Embed footer text')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('image')
                .setDescription('Image URL for embed')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('thumbnail')
                .setDescription('Thumbnail URL for embed')
                .setRequired(false))
        .addChannelOption(option =>
            option.setName('channel')
                .setDescription('Channel to send the embed to')
                .setRequired(false))
        .addBooleanOption(option =>
            option.setName('webhook')
                .setDescription('Send using webhook')),

    new SlashCommandBuilder()
        .setName('announce')
        .setDescription('Send an announcement embed')
        .addStringOption(option =>
            option.setName('title')
                .setDescription('Announcement title')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('message')
                .setDescription('Announcement message')
                .setRequired(true))
        .addChannelOption(option =>
            option.setName('channel')
                .setDescription('Channel to announce in')
                .setRequired(false))
        .addBooleanOption(option =>
            option.setName('everyone')
                .setDescription('Ping @everyone')
                .setRequired(false)),

    new SlashCommandBuilder()
        .setName('profile')
        .setDescription('Manage your personalized profile')
        .addSubcommand(subcommand =>
            subcommand
                .setName('set')
                .setDescription('Set your profile information')
                .addStringOption(option =>
                    option.setName('nickname')
                        .setDescription('Your preferred nickname')
                        .setRequired(false))
                .addStringOption(option =>
                    option.setName('bio')
                        .setDescription('Your bio/description')
                        .setRequired(false))
                .addStringOption(option =>
                    option.setName('color')
                        .setDescription('Your favorite color (hex code)')
                        .setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('view')
                .setDescription('View a user\'s profile')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('User to view profile of')
                        .setRequired(false))),

    new SlashCommandBuilder()
        .setName('greet')
        .setDescription('Send a personalized greeting')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('User to greet')
                .setRequired(false)),

    new SlashCommandBuilder()
        .setName('reaction-role')
        .setDescription('Create a compact reaction role message')
        .addStringOption(option =>
            option.setName('title')
                .setDescription('Header title')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('description')
                .setDescription('Description text')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('decorative_emojis')
                .setDescription('5 decorative emoji/gif links (separate with | )')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('emoji1')
                .setDescription('First reaction emoji')
                .setRequired(true))
        .addRoleOption(option =>
            option.setName('role1')
                .setDescription('First role')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('color')
                .setDescription('Embed color (hex code like #FF0000)')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('thumbnail')
                .setDescription('Thumbnail image URL')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('start_decoration')
                .setDescription('Decoration image at start of description')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('end_decoration')
                .setDescription('Decoration image at end of description')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('emoji2')
                .setDescription('Second reaction emoji')
                .setRequired(false))
        .addRoleOption(option =>
            option.setName('role2')
                .setDescription('Second role')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('emoji3')
                .setDescription('Third reaction emoji')
                .setRequired(false))
        .addRoleOption(option =>
            option.setName('role3')
                .setDescription('Third role')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('emoji4')
                .setDescription('Fourth reaction emoji')
                .setRequired(false))
        .addRoleOption(option =>
            option.setName('role4')
                .setDescription('Fourth role')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('footer_gif')
                .setDescription('Footer GIF image link')
                .setRequired(false)),

    new SlashCommandBuilder()
        .setName('setup-webhook')
        .setDescription('Setup webhook for a channel')
        .addChannelOption(option =>
            option.setName('channel')
                .setDescription('Channel to setup webhook for')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('name')
                .setDescription('Webhook name')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('webhook_url')
                .setDescription('Existing webhook URL to use (format: https://discord.com/api/webhooks/ID/TOKEN)')
                .setRequired(false)),

    new SlashCommandBuilder()
        .setName('remove-reaction-role')
        .setDescription('Remove a reaction role message')
        .addStringOption(option =>
            option.setName('message_id')
                .setDescription('ID of the reaction role message to remove')
                .setRequired(true)),

    new SlashCommandBuilder()
        .setName('help')
        .setDescription('Show bot commands and features'),

    new SlashCommandBuilder()
        .setName('stats')
        .setDescription('Show server and bot statistics')
];

client.once('ready', async () => {
    console.log(`✅ ${client.user.tag} is online and ready!`);
    console.log('🎭 Personalized Assistant & Reaction Role Bot');
    console.log('📋 Features: Say Commands, Embeds, Reaction Roles, User Profiles, Webhooks');

    loadData();

    // Register slash commands
    const rest = new REST().setToken(process.env.DISCORD_TOKEN);

    try {
        console.log('🔄 Registering slash commands...');
        await rest.put(
            Routes.applicationCommands(client.user.id),
            { body: commands }
        );
        console.log('✅ Slash commands registered successfully!');
    } catch (error) {
        console.error('❌ Error registering commands:', error);
    }
});

client.on('interactionCreate', async interaction => {
    if (interaction.isCommand()) {
        // Check if user is bot owner for all commands
        if (!isBotOwner(interaction.user.id)) {
            return interaction.reply({ content: '❌ Only the bot owner can use this command!', ephemeral: true });
        }

        const { commandName } = interaction;

        if (commandName === 'say') {
            const message = interaction.options.getString('message') || '';
            const attachment = interaction.options.getAttachment('attachment');
            const channel = interaction.options.getChannel('channel') || interaction.channel;
            const useWebhook = interaction.options.getBoolean('webhook') ?? true;

            if (!message && !attachment) {
                return interaction.reply({ content: '❌ You must provide either a message or an attachment!', ephemeral: true });
            }

            try {
                const messageOptions = {
                    content: message || undefined,
                    files: attachment ? [attachment] : undefined
                };

                if (useWebhook) {
                    let webhook = webhooks[channel.id];
                    if (!webhook) {
                        try {
                            const createdWebhook = await channel.createWebhook({
                                name: 'Assistant Bot',
                                avatar: client.user.displayAvatarURL()
                            });
                            webhook = {
                                id: createdWebhook.id,
                                token: createdWebhook.token
                            };
                            webhooks[channel.id] = webhook;
                            saveData();
                        } catch (webhookError) {
                            console.error('Failed to create webhook:', webhookError);
                            await channel.send(messageOptions);
                            return await interaction.reply({ content: `✅ Message sent to ${channel} (webhook creation failed, used regular message)!`, ephemeral: true });
                        }
                    }

                    try {
                        const webhookClient = new WebhookClient(webhook);
                        await webhookClient.send({
                            ...messageOptions,
                            username: interaction.member.displayName,
                            avatarURL: interaction.user.displayAvatarURL()
                        });
                        webhookClient.destroy();
                    } catch (webhookError) {
                        console.error('Webhook send failed:', webhookError);
                        if (webhookError.code === 10015 || webhookError.code === 50027) {
                            delete webhooks[channel.id];
                            saveData();
                        }
                        await channel.send(messageOptions);
                        return await interaction.reply({ content: `✅ Message sent to ${channel} (webhook failed, used regular message)!`, ephemeral: true });
                    }
                } else {
                    await channel.send(messageOptions);
                }

                await interaction.reply({ content: `✅ Message sent to ${channel}!`, ephemeral: true });
            } catch (error) {
                console.error('Error sending message:', error);
                await interaction.reply({ content: '❌ Failed to send message!', ephemeral: true });
            }
        }

        else if (commandName === 'embed') {
            const title = interaction.options.getString('title');
            const description = interaction.options.getString('description') || '';
            const color = interaction.options.getString('color') || '#00AE86';
            const footer = interaction.options.getString('footer') || '';
            const image = interaction.options.getString('image') || '';
            const thumbnail = interaction.options.getString('thumbnail') || '';
            const channel = interaction.options.getChannel('channel') || interaction.channel;
            const useWebhook = interaction.options.getBoolean('webhook') ?? true;

            try {
                const embed = new EmbedBuilder()
                    .setTitle(title)
                    .setDescription(description)
                    .setColor(color.startsWith('#') ? color : `#${color}`)
                    .setTimestamp();

                if (footer) embed.setFooter({ text: footer });
                if (image) embed.setImage(image);
                if (thumbnail) embed.setThumbnail(thumbnail);

                const messageOptions = { embeds: [embed] };

                if (useWebhook) {
                    let webhook = webhooks[channel.id];
                    if (!webhook) {
                        try {
                            const createdWebhook = await channel.createWebhook({
                                name: 'Assistant Bot',
                                avatar: client.user.displayAvatarURL()
                            });
                            webhook = {
                                id: createdWebhook.id,
                                token: createdWebhook.token
                            };
                            webhooks[channel.id] = webhook;
                            saveData();
                        } catch (webhookError) {
                            console.error('Failed to create webhook:', webhookError);
                            await channel.send(messageOptions);
                            return await interaction.reply({ content: `✅ Embed sent to ${channel} (webhook creation failed, used regular message)!`, ephemeral: true });
                        }
                    }

                    try {
                        const webhookClient = new WebhookClient(webhook);
                        await webhookClient.send({
                            ...messageOptions,
                            username: interaction.member.displayName,
                            avatarURL: interaction.user.displayAvatarURL()
                        });
                        webhookClient.destroy();
                    } catch (webhookError) {
                        console.error('Webhook send failed:', webhookError);
                        if (webhookError.code === 10015 || webhookError.code === 50027) {
                            delete webhooks[channel.id];
                            saveData();
                        }
                        await channel.send(messageOptions);
                        return await interaction.reply({ content: `✅ Embed sent to ${channel} (webhook failed, used regular message)!`, ephemeral: true });
                    }
                } else {
                    await channel.send(messageOptions);
                }

                await interaction.reply({ content: `✅ Embed sent to ${channel}!`, ephemeral: true });
            } catch (error) {
                console.error('Error sending embed:', error);
                await interaction.reply({ content: '❌ Failed to send embed!', ephemeral: true });
            }
        }

        else if (commandName === 'announce') {
            const title = interaction.options.getString('title');
            const message = interaction.options.getString('message');
            const channel = interaction.options.getChannel('channel') || interaction.channel;
            const pingEveryone = interaction.options.getBoolean('everyone') || false;

            try {
                const embed = new EmbedBuilder()
                    .setTitle(`📢 ${title}`)
                    .setDescription(message)
                    .setColor('#FF6B35')
                    .setTimestamp()
                    .setFooter({ text: `Announced by ${interaction.user.username}`, iconURL: interaction.user.displayAvatarURL() });

                const content = pingEveryone ? '@everyone' : '';

                await channel.send({
                    content: content,
                    embeds: [embed]
                });

                await interaction.reply({ content: `✅ Announcement sent to ${channel}!`, ephemeral: true });
            } catch (error) {
                console.error('Error sending announcement:', error);
                await interaction.reply({ content: '❌ Failed to send announcement!', ephemeral: true });
            }
        }

        else if (commandName === 'profile') {
            const subcommand = interaction.options.getSubcommand();

            if (subcommand === 'set') {
                const nickname = interaction.options.getString('nickname');
                const bio = interaction.options.getString('bio');
                const color = interaction.options.getString('color');

                if (!userProfiles[interaction.user.id]) {
                    userProfiles[interaction.user.id] = {};
                }

                if (nickname) userProfiles[interaction.user.id].nickname = nickname;
                if (bio) userProfiles[interaction.user.id].bio = bio;
                if (color) userProfiles[interaction.user.id].color = color.startsWith('#') ? color : `#${color}`;

                saveData();

                const embed = new EmbedBuilder()
                    .setTitle('✅ Profile Updated!')
                    .setDescription('Your profile has been successfully updated.')
                    .setColor(userProfiles[interaction.user.id].color || '#00AE86')
                    .setThumbnail(interaction.user.displayAvatarURL());

                await interaction.reply({ embeds: [embed], ephemeral: true });
            }

            else if (subcommand === 'view') {
                const user = interaction.options.getUser('user') || interaction.user;
                const profile = userProfiles[user.id];

                const embed = new EmbedBuilder()
                    .setTitle(`${user.username}'s Profile`)
                    .setThumbnail(user.displayAvatarURL())
                    .setColor(profile?.color || '#00AE86')
                    .setTimestamp();

                if (profile?.nickname) {
                    embed.addFields({ name: 'Nickname', value: profile.nickname, inline: true });
                }
                if (profile?.bio) {
                    embed.addFields({ name: 'Bio', value: profile.bio, inline: false });
                }

                embed.addFields(
                    { name: 'Discord User', value: `<@${user.id}>`, inline: true },
                    { name: 'User ID', value: user.id, inline: true }
                );

                await interaction.reply({ embeds: [embed] });
            }
        }

        else if (commandName === 'greet') {
            const user = interaction.options.getUser('user') || interaction.user;
            const profile = userProfiles[user.id];
            const greetings = [
                'Hello there!',
                'Hey!',
                'Hi!',
                'Greetings!',
                'Welcome!',
                'Good to see you!'
            ];

            const randomGreeting = greetings[Math.floor(Math.random() * greetings.length)];
            const nickname = profile?.nickname || user.username;

            const embed = new EmbedBuilder()
                .setTitle(`${randomGreeting} ${nickname}! 👋`)
                .setDescription(`Hope you're having a great day!`)
                .setColor(profile?.color || '#00AE86')
                .setThumbnail(user.displayAvatarURL())
                .setTimestamp();

            await interaction.reply({ embeds: [embed] });
        }

        else if (commandName === 'help') {
            const embed = new EmbedBuilder()
                .setTitle('🤖 Assistant Bot Commands')
                .setDescription('Here are all the available commands:')
                .setColor('#00AE86')
                .addFields(
                    { name: '💬 Say Commands', value: '`/say` - Send messages with files\n`/embed` - Create custom embeds\n`/announce` - Send announcements', inline: false },
                    { name: '👤 Profile System', value: '`/profile set` - Set your profile\n`/profile view` - View profiles\n`/greet` - Send personalized greetings', inline: false },
                    { name: '🎭 Reaction Roles', value: '`/reaction-role` - Create compact reaction roles\n`/remove-reaction-role` - Remove reaction roles', inline: false },
                    { name: '🔗 Webhooks', value: '`/setup-webhook` - Setup channel webhooks', inline: false },
                    { name: '📊 Other', value: '`/stats` - Bot statistics\n`/help` - Show this help', inline: false }
                )
                .setFooter({ text: 'Bot Owner Only', iconURL: client.user.displayAvatarURL() })
                .setTimestamp();

            await interaction.reply({ embeds: [embed] });
        }

        else if (commandName === 'stats') {
            const embed = new EmbedBuilder()
                .setTitle('📊 Bot Statistics')
                .setColor('#00AE86')
                .addFields(
                    { name: 'Servers', value: client.guilds.cache.size.toString(), inline: true },
                    { name: 'Users', value: client.users.cache.size.toString(), inline: true },
                    { name: 'Channels', value: client.channels.cache.size.toString(), inline: true },
                    { name: 'Registered Profiles', value: Object.keys(userProfiles).length.toString(), inline: true },
                    { name: 'Active Webhooks', value: Object.keys(webhooks).length.toString(), inline: true },
                    { name: 'Reaction Roles', value: Object.keys(reactionRoles).length.toString(), inline: true }
                )
                .setThumbnail(client.user.displayAvatarURL())
                .setTimestamp();

            await interaction.reply({ embeds: [embed] });
        }

        else if (commandName === 'reaction-role') {
            const title = interaction.options.getString('title');
            const description = interaction.options.getString('description');
            const color = interaction.options.getString('color') || '#00AE86';
            const thumbnail = interaction.options.getString('thumbnail');
            const startDecoration = interaction.options.getString('start_decoration');
            const endDecoration = interaction.options.getString('end_decoration');
            const decorativeEmojis = interaction.options.getString('decorative_emojis').split('|').map(e => e.trim());
            const footerGif = interaction.options.getString('footer_gif');

            const roles = [];
            const emojis = [];

            for (let i = 1; i <= 4; i++) {
                const role = interaction.options.getRole(`role${i}`);
                const emoji = interaction.options.getString(`emoji${i}`);

                if (role && emoji) {
                    roles.push(role);
                    emojis.push(emoji);
                }
            }

            if (roles.length === 0) {
                return interaction.reply({ content: '❌ You must provide at least one role and emoji!', ephemeral: true });
            }

            // Create compact description with decorative elements
            let compactDescription = '';
            
            // Add decorative emojis at top
            compactDescription += `${decorativeEmojis.slice(0, 5).join(' ')}\n\n`;
            
            // Add main description
            compactDescription += `${description}\n\n`;
            
            // Add the reaction emojis
            const reactionEmojiList = emojis.slice(0, 4).join(' ');
            compactDescription += `${reactionEmojiList}`;

            const embeds = [];

            // Start decoration embed (if provided)
            if (startDecoration) {
                const startEmbed = new EmbedBuilder()
                    .setImage(startDecoration)
                    .setColor(color.startsWith('#') ? color : `#${color}`);
                embeds.push(startEmbed);
            }

            // Main embed
            const mainEmbed = new EmbedBuilder()
                .setTitle(title)
                .setDescription(compactDescription)
                .setColor(color.startsWith('#') ? color : `#${color}`);

            if (thumbnail) {
                mainEmbed.setThumbnail(thumbnail);
            }

            if (footerGif) {
                mainEmbed.setImage(footerGif);
            }

            embeds.push(mainEmbed);

            // End decoration embed (if provided)
            if (endDecoration) {
                const endEmbed = new EmbedBuilder()
                    .setImage(endDecoration)
                    .setColor(color.startsWith('#') ? color : `#${color}`);
                embeds.push(endEmbed);
            }

            try {
                const message = await interaction.channel.send({
                    embeds: embeds
                });

                // Add reactions to the message
                for (const emoji of emojis) {
                    try {
                        await message.react(emoji);
                    } catch (error) {
                        console.error(`Failed to add reaction ${emoji}:`, error);
                    }
                }

                reactionRoles[message.id] = {
                    guildId: interaction.guild.id,
                    channelId: interaction.channel.id,
                    roleEmojiMap: {}
                };

                // Map emojis to roles
                emojis.forEach((emoji, index) => {
                    if (roles[index]) {
                        reactionRoles[message.id].roleEmojiMap[emoji] = roles[index].id;
                    }
                });

                saveData();

                await interaction.reply({ content: `✅ Compact reaction role created with ${roles.length} roles!`, ephemeral: true });
            } catch (error) {
                console.error('Error creating reaction role:', error);
                await interaction.reply({ content: '❌ Failed to create reaction role message!', ephemeral: true });
            }
        }

        else if (commandName === 'setup-webhook') {
            const channel = interaction.options.getChannel('channel');
            const name = interaction.options.getString('name') || 'Assistant Bot';
            const webhookUrl = interaction.options.getString('webhook_url');

            try {
                if (webhookUrl) {
                    const webhookMatch = webhookUrl.match(/https:\/\/discord\.com\/api\/webhooks\/(\d+)\/([^\/\s]+)/);

                    if (!webhookMatch) {
                        return interaction.reply({ content: '❌ Invalid webhook URL format! Use: https://discord.com/api/webhooks/ID/TOKEN', ephemeral: true });
                    }

                    const [, webhookId, webhookToken] = webhookMatch;
                    const testWebhook = new WebhookClient({ id: webhookId, token: webhookToken });

                    webhooks[channel.id] = {
                        id: webhookId,
                        token: webhookToken
                    };
                    saveData();

                    await interaction.reply({ content: `✅ Webhook configured for ${channel} using provided URL!`, ephemeral: true });
                } else {
                    const webhook = await channel.createWebhook({
                        name: name,
                        avatar: client.user.displayAvatarURL()
                    });

                    webhooks[channel.id] = {
                        id: webhook.id,
                        token: webhook.token
                    };
                    saveData();

                    await interaction.reply({ content: `✅ New webhook created for ${channel}!`, ephemeral: true });
                }
            } catch (error) {
                console.error('Error setting up webhook:', error);
                if (error.code === 10015) {
                    await interaction.reply({ content: '❌ Invalid webhook URL or webhook not found!', ephemeral: true });
                } else {
                    await interaction.reply({ content: '❌ Failed to setup webhook!', ephemeral: true });
                }
            }
        }

        else if (commandName === 'remove-reaction-role') {
            const messageId = interaction.options.getString('message_id');

            if (reactionRoles[messageId]) {
                delete reactionRoles[messageId];
                saveData();

                try {
                    const message = await interaction.channel.messages.fetch(messageId);
                    await message.delete();
                } catch (error) {
                    console.log('Could not delete message (may already be deleted)');
                }

                await interaction.reply({ content: '✅ Reaction role removed!', ephemeral: true });
            } else {
                await interaction.reply({ content: '❌ Reaction role message not found!', ephemeral: true });
            }
        }
    }

    else if (interaction.isButton()) {
        if (interaction.customId.startsWith('role_')) {
            const roleId = interaction.customId.replace('role_', '');
            const role = interaction.guild.roles.cache.get(roleId);

            if (!role) {
                return interaction.reply({ content: '❌ Role not found!', ephemeral: true });
            }

            try {
                const member = interaction.member;

                if (member.roles.cache.has(roleId)) {
                    await member.roles.remove(role);
                    await interaction.reply({ content: `✅ Removed **${role.name}**`, ephemeral: true });
                } else {
                    await member.roles.add(role);
                    await interaction.reply({ content: `✅ Added **${role.name}**`, ephemeral: true });
                }
            } catch (error) {
                console.error('Error managing role:', error);
                await interaction.reply({ content: '❌ Failed to manage role!', ephemeral: true });
            }
        }
    }
});

// Handle reaction roles
client.on('messageReactionAdd', async (reaction, user) => {
    if (user.bot) return;

    const message = reaction.message;
    const reactionRoleData = reactionRoles[message.id];

    if (!reactionRoleData) return;

    const emoji = reaction.emoji.name || reaction.emoji.toString();
    const roleId = reactionRoleData.roleEmojiMap[emoji];

    if (!roleId) return;

    try {
        const guild = client.guilds.cache.get(reactionRoleData.guildId);
        const member = await guild.members.fetch(user.id);
        const role = guild.roles.cache.get(roleId);

        if (role && !member.roles.cache.has(roleId)) {
            await member.roles.add(role);
        }
    } catch (error) {
        console.error('Error adding role via reaction:', error);
    }
});

client.on('messageReactionRemove', async (reaction, user) => {
    if (user.bot) return;

    const message = reaction.message;
    const reactionRoleData = reactionRoles[message.id];

    if (!reactionRoleData) return;

    const emoji = reaction.emoji.name || reaction.emoji.toString();
    const roleId = reactionRoleData.roleEmojiMap[emoji];

    if (!roleId) return;

    try {
        const guild = client.guilds.cache.get(reactionRoleData.guildId);
        const member = await guild.members.fetch(user.id);
        const role = guild.roles.cache.get(roleId);

        if (role && member.roles.cache.has(roleId)) {
            await member.roles.remove(role);
        }
    } catch (error) {
        console.error('Error removing role via reaction:', error);
    }
});

// Welcome message for new members
client.on('guildMemberAdd', member => {
    const welcomeChannel = member.guild.systemChannel;
    if (welcomeChannel) {
        const embed = new EmbedBuilder()
            .setTitle(`Welcome to ${member.guild.name}! 🎉`)
            .setDescription(`Hey ${member.user.username}, welcome to our server!`)
            .setColor('#00AE86')
            .setThumbnail(member.user.displayAvatarURL())
            .setTimestamp();

        welcomeChannel.send({ embeds: [embed] });
    }
});

// Handle bot shutdown gracefully
process.on('SIGINT', () => {
    console.log('\n🔄 Saving data before shutdown...');
    saveData();
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n🔄 Saving data before shutdown...');
    saveData();
    process.exit(0);
});

client.login(process.env.DISCORD_TOKEN);
