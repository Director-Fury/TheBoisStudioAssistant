# Jarvis - TBS | Discord Bot

**Jarvis - TBS** is a feature-rich Discord bot for moderation, community tools, economy systems, and utilities. It is built with Discord.js v14 and PostgreSQL for persistent bot data.

[![Support Server](https://img.shields.io/badge/-Support%20Server-%235865F2?logo=discord&logoColor=white&style=flat-square&logoWidth=20)](https://discord.gg/8kJBYhTGW9)
[![Discord.js](https://img.shields.io/npm/v/discord.js?style=flat-square&labelColor=%23202225&color=%23202225&logo=npm&logoColor=white&logoWidth=20)](https://www.npmjs.com/package/discord.js)
![PostgreSQL](https://img.shields.io/badge/-PostgreSQL-%23336791?logo=postgresql&logoColor=white&style=flat-square&logoWidth=20)

## Table of Contents

- [Features Overview](#features-overview)
- [Quick Setup](#quick-setup)
- [Manual Installation Steps](#manual-installation-steps)
- [Support Server](https://discord.gg/QnWNz2dKCE)
- [Required Bot Intents](#bot-intents)
- [Contributing](#contributing)

<a name="features-overview"></a>
## Features Overview

Jarvis - TBS offers a complete suite of tools for Discord server management and community engagement:

<table>
<tr>
<td width="50%" valign="top">

### Moderation & Administration
- **Mass Actions** - Bulk ban/kick capabilities
- **User Notes** - Keep detailed moderation records
- **Case Management** - View and track all mod actions

### Economy System
- **Shop & Inventory** - Buy and manage items
- **Gambling** - Risk it for rewards
- **Pay System** - Transfer money between users

### Fun & Entertainment
- **Random Facts** - Learn something new
- **Wanted Poster** - Create fun wanted images
- **Text Reversal** - Reverse any text

### Advanced Ticket System
- **Claim & Priority** - Staff ticket management
- **Ticket Limits** - Prevent spam
- **Transcript System** - Save ticket history

### Server Stats
- **Member Counter** - Live member count channels
- **Voice Counters** - Track voice stats
- **Dynamic Updates** - Real-time channel updates

### Reaction Roles
- **Role Assignment** - Self-assignable roles
- **Emoji Selection** - Reaction-based system
- **Multi-role Support** - Multiple role options

</td>
<td width="50%" valign="top">

### Leveling & XP System
- **XP Tracking** - Automatic message-based XP
- **Level Roles** - Auto-assign roles by level
- **Custom Configuration** - Personalize leveling

### Giveaways & Events
- **Multiple Winners** - Support multi-winner giveaways
- **Auto Picking** - Automatic winner selection
- **Reroll System** - Pick new winners if needed

### Birthday System
- **Birthday Tracking** - Never miss a birthday
- **Auto Announcements** - Celebrate automatically
- **Timezone Support** - Accurate worldwide tracking

### Utility Tools
- **Report System** - Report issues to staff
- **Todo Lists** - Personal task management
- **First Message** - Jump to channel's first message

### Welcome System
- **Welcome Messages** - Greet new members
- **Auto Roles** - Assign roles on join
- **Custom Embeds** - Personalized messages

</td>
</tr>
</table>

<a name="quick-setup"></a>
## Quick Setup (Recommended for non-coders)

### Video Tutorial
For a detailed step-by-step setup guide, watch our comprehensive video tutorial:
[**TitanBot Setup Tutorial**](https://www.youtube.com/@TouchDisc)

## Docker Deployment (Recommended)

Jarvis - TBS is fully containerized for easy deployment.

1. **Clone the repository:**
   ```bash
   git clone https://github.com/codebymitch/TitanBot.git
   cd TitanBot
   ```

2. **Configure environment variables:**
   Create a `.env` file from `.env.example` and fill in your bot details and PostgreSQL credentials.

3. **Start the containers:**
   ```bash
   docker-compose up -d
   ```

This will start both the bot and a persistent PostgreSQL database.

## Cloudflare Containers Deployment

The Cloudflare build command `npx wrangler deploy` requires a Wrangler
configuration and a container image. This repository now includes both, and
deploys Jarvis as a Cloudflare Container rather than as a static Pages site.
Cloudflare Containers require the Workers Paid plan and are billed for
container resources; they are not a free always-on service.

1. Use the repository root as the Workers Builds root directory and deploy the
   production branch with `npm ci` as the install command and
   `npx wrangler deploy` as the deploy command.
2. Add the required Worker variables `CLIENT_ID`, `GUILD_IDS`,
   `POSTGRES_HOST`, `POSTGRES_DB`, and `POSTGRES_USER`. `GUILD_IDS` must contain
   at least two unique Discord server IDs.
3. Add `DISCORD_TOKEN` and `POSTGRES_PASSWORD` as Worker secrets. Never put
   these values in `wrangler.jsonc`, the Docker image, or a public build log.
4. Point `POSTGRES_HOST` at a PostgreSQL service reachable from Cloudflare.
   `localhost` and the PostgreSQL service in the local `docker-compose.yml`
   are not reachable from the Cloudflare Container. Set `POSTGRES_SSL=true`
   for a database that requires TLS.
5. To enable the optional Lovable dashboard bridge, add `SUPABASE_URL` as a
   Worker variable and `SUPABASE_SECRET_KEY` as a Worker secret.

The scheduled Worker starts Jarvis after deployment and checks the container
every 15 minutes. It refreshes Cloudflare's six-hour inactivity timeout, so
the container can stay online without your laptop. Cloudflare may still stop
containers for maintenance or other platform events; this is not a guaranteed
uptime service. Check Worker and Container logs in the Cloudflare dashboard if
the bot does not come online.

### Neon PostgreSQL

The local Node.js app can use a Neon PostgreSQL branch by setting up the Neon
CLI in the project and running `neon deploy`. The CLI pulls `DATABASE_URL` and
`DATABASE_URL_UNPOOLED` into `.env` (or `.env.local` if `.env` does not exist).
The app uses the pooled `DATABASE_URL`; migrations, backups, and restore
operations prefer `DATABASE_URL_UNPOOLED` for direct connections. Both URLs
are secrets and must not be committed. When `DATABASE_URL` is present, it takes
precedence over legacy `POSTGRES_*` connection settings.

### Lovable dashboard and Supabase

The optional dashboard bridge syncs redacted slash-command outcomes and level
data to Supabase, and polls an allowlisted control queue for level changes.
Jarvis requires `SUPABASE_URL` and the server-only `SUPABASE_SECRET_KEY`;
configure them as environment variables locally or as a Cloudflare Worker
variable and secret. Never put the secret key in Lovable's browser environment,
the repository, or `wrangler.jsonc`. Lovable's browser should use the
publishable key and Supabase Auth.

Apply `supabase/migrations/20261126120000_jarvis_dashboard.sql` to the project
before enabling the bridge. Provision dashboard memberships through a trusted
server or the Supabase SQL Editor; authenticated browser users cannot create
or change their own membership roles. For example, after replacing each
placeholder, provision a dashboard owner in the SQL Editor:

```sql
insert into public.jarvis_dashboard_memberships
  (auth_user_id, guild_id, discord_user_id, role)
values
  ('<AUTH_USER_UUID>', '<GUILD_ID>', '<DISCORD_USER_ID>', 'owner');
```

The authenticated Lovable app can submit an allowed level request through the
`jarvis_control_requests` table:

```js
await supabase.from('jarvis_control_requests').insert({
  action: 'set_level',
  guild_id: guildId,
  target_user_id: discordUserId,
  payload: { level: 10 }
});
```

Jarvis polls requests about once per minute. It accepts `set_level` only from
an owner/admin membership, and independently checks the enabled guild,
requester's Discord identity, self-targeting, and target guild membership.
Command logs store command names and outcomes, not option values or message
content. Supabase syncing is optional; the bot continues using its configured
primary PostgreSQL database for bot operation.

#### Easy Windows setup and startup

Install Node.js 18 or later, clone the project, and double-click
`Setup Jarvis.bat`. On first run it creates `.env` from `.env.example` and
opens it if the Discord token, client ID, or server IDs still need configuring.
Save the file and double-click the setup file again. The setup installs any
missing runtime dependencies automatically. It then
registers Jarvis to start at Windows sign-in and creates a desktop shortcut.

For the same bot data on your laptop and desktop, configure the same Neon
`DATABASE_URL` in each device's local `.env` file. Keep `.env` private and do
not commit or send it through public channels. Docker Compose uses that URL
when configured; otherwise it uses the local PostgreSQL container.

Open **Jarvis - TBS** from the desktop to launch the local web control panel. It shows task status and recent logs, lets you edit supported settings, and can start, stop, or restart the bot. Start, stop, and restart require a staff control password created on first use. The panel binds to `127.0.0.1`; saved settings apply after the bot restarts.

The task uses Docker Compose when Docker Desktop is installed. Otherwise, it
runs the bot directly with Node.js. If PostgreSQL is unavailable, the bot
falls back to in-memory storage and data is lost when the process restarts.
Startup output is recorded in `logs/startup.log`.

### Developer-only commands

Developer commands are limited to Discord user IDs listed in `OWNER_IDS`.
`/maintenance mode:Enable` switches the bot to Do Not Disturb, pauses support
DM forwarding, and replies to incoming DMs with the maintenance notice. The
setting is stored in the bot database and restored after restart when using
persistent database storage.
`/maintenance mode:Disable` restores the configured presence and DM forwarding.
`/dm-remove` requires confirmation and removes only messages authored by the bot
from the selected user's DM history; it cannot remove messages written by users.
The additional `/dev-status`, `/dev-guilds`, and `/dev-config` commands provide
runtime, connected-server, and non-secret configuration diagnostics.

### Using GitHub Container Registry

The bot is automatically published to GitHub Container Registry on every push to main.

```bash
docker pull ghcr.io/codebymitch/titanbot:main
```

<a name="manual-installation-steps"></a>
## Manual Installation Steps

### Prerequisites
- Node.js 18.0.0 or higher
- PostgreSQL server (recommended) or memory storage fallback
- Discord bot application with proper intents

1. **Clone the Repository**
   ```bash
   git clone https://github.com/codebymitch/TitanBot.git
   cd TitanBot
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Configure Environment Variables**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your configuration (only the following variables require configuration, leave remaining variables as default):
   ```env
   # Discord Bot Configuration
   DISCORD_TOKEN=your_discord_bot_token_here
   CLIENT_ID=your_discord_client_id_here
   GUILD_IDS=your_first_discord_guild_id_here,your_second_discord_guild_id_here
   OWNER_IDS=your_discord_user_id_here

   # Optional: full HTTPS URL for the Lovable community suggestions page
   LOVABLE_SUGGESTION_URL=

   # Optional: server-side Supabase dashboard bridge
   SUPABASE_URL=
   SUPABASE_SECRET_KEY=

   # PostgreSQL Configuration (Primary Database)
   POSTGRES_URL=postgresql://postgres:yourpassword@localhost:5432/titanbot
   POSTGRES_HOST=localhost
   POSTGRES_PORT=5432
   POSTGRES_DB=titanbot
   POSTGRES_USER=postgres
   POSTGRES_PASSWORD=yourpassword
   ```
   Set `LOVABLE_SUGGESTION_URL` to your public suggestions page URL to enable `/suggestion`.

   Production note:
   - `NODE_ENV=production`
   - `LOG_LEVEL=warn` for a clean production console (critical issues + startup status)
   - `LOG_LEVEL=info` if you want more detailed operational logs
   - If your chosen `PORT` is already used, Jarvis - TBS automatically tries the next port(s)

   Environment options reference:
   - `NODE_ENV`: `development`, `production`, `test` (any non-`production` value is treated as non-production)
   - `LOG_LEVEL`: `error`, `warn`, `info`, `http`, `verbose`, `debug`, `silly`
   - Accepted aliases for `LOG_LEVEL` in this bot: `warns`, `warning`, `warnings` → `warn`

   Recommended production `.env` (easy mode + default mode):
   ```env
   NODE_ENV=production
   LOG_LEVEL=warn
   WEB_HOST=0.0.0.0
   PORT=3000
   PORT_RETRY_ATTEMPTS=5
   ```
   This gives clear startup/online status messages while keeping logs simple for non-technical operators.
   If port `3000` is busy, the bot tries the next available ports automatically (up to `PORT_RETRY_ATTEMPTS`).

4. **Setup PostgreSQL Database** (Optional but recommended)
   ```bash
   # Create database and user
   createdb titanbot
   createuser titanbot
   psql -c "ALTER USER titanbot PASSWORD 'yourpassword';"
   psql -c "GRANT ALL PRIVILEGES ON DATABASE titanbot TO titanbot;"
   ```

5. **Initialize the Database Schema**
   ```bash
   npm run migrate
   ```

6. **Start the Bot**
   ```bash
   npm start
   ```
<a name="bot-intents"></a>

## Required Bot Intents
Jarvis - TBS requires the following Discord intents:
- **Guilds**
- **Guild Messages**
- **Message Content**
- **Guild Members**
- **Guild Message Reactions**
- **Guild Voice States**
- **Direct Messages**
- **Bot**
- **Applications.commands**

### Required Permissions
- **View Channels**
- **Send Messages**
- **Embed Links**
- **Attach Files**
- **Read Message History**
- **Manage Messages**
- **Manage Channels**
- **Manage Roles**
- **Kick Members**
- **Manage Messages**
- **Ban Members**
- **Moderate Members**
- **Connect**

<a name="contributing"></a>
## Contributing

We welcome contributions to Jarvis - TBS! Here's how you can help:

1. **Fork the repository**
2. **Create a feature branch**
3. **Make your changes**
4. **Test thoroughly**
5. **Submit a pull request**

### Development Guidelines
- Follow existing code style
- Add proper error handling
- Include documentation for new features
- Test with PostgreSQL and memory storage

## License

Jarvis - TBS is released under the MIT License. See [LICENSE](LICENSE) for details.

## Thank You

Thank you for choosing Jarvis - TBS for your Discord server! We're constantly working to improve and add new features based on community feedback.

*Last updated: May 2026*
