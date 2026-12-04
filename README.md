<p align="center">
  <img src="https://raw.githubusercontent.com/s1paqcode/Long-Tags/main/banner.png" alt="Long Tags by S1paQ" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-1.2.1-5865f2?style=for-the-badge" alt="Version 1.2.1">
  <img src="https://img.shields.io/badge/Endcord-Plugin-23a55a?style=for-the-badge" alt="Endcord Plugin">
  <img src="https://img.shields.io/badge/Made%20by-S1paQ-f0b232?style=for-the-badge" alt="Made by S1paQ">
</p>

<h3 align="center">Your own tag behind your name, just like OFFICIAL or BOT.</h3>

---

## What is Long Tags?

Discord shows a wide tag right behind the name of official accounts and bots. **Long Tags** lets you build one yourself: your own text and colors, an optional outline and an icon in front.

You can only wear **your own** tag. Every Endcord user with Long Tags sees the tags of the others. Regular Discord users see nothing.

<p align="center">
  <img src="https://raw.githubusercontent.com/s1paqcode/Long-Tags/main/chat.png" alt="Long Tags in the chat" width="90%">
</p>

## Installation

1. Open Endcord and go to **Settings > Endcord > Plugins**.
2. Tap **Install** and paste this link:

   ```
   https://raw.githubusercontent.com/s1paqcode/Long-Tags/main/
   ```

3. Confirm the community plugin notice and enable the plugin.
4. Type **`/long-tag`** in any chat.

## The menu

<p align="center">
  <img src="https://raw.githubusercontent.com/s1paqcode/Long-Tags/main/menu.png" alt="My tags and editor" width="100%">
</p>

| Tab | What it does |
|---|---|
| **Mine** | All your saved tags. Tap to equip, tap again to unequip. Edit and delete right from the list. |
| **Presets** | 12 ready-made tags: OFFICIAL, BOT, APP, SYSTEM, OWNER, ADMIN, MOD, SUPPORT, DEV, PARTNER, VIP and ENDCORD. Equip them directly or customize them. |
| **Editor** | Build your own tag with a live preview of the chat and your profile. |
| **Status** | Connection, how many Endcord users wear a tag, your backup key and whether every feature is running. |

## The editor

- **Text** up to 20 characters, one tap to make it uppercase
- **Background** and **text color**: 24 swatches or any hex code
- **Outline** on or off, with its own color
- **Icon before the text**, four options:
  - **None**
  - **Check** like the OFFICIAL tag
  - **Library** with 300 icons and search, automatically tinted in your text color
  - **Image** from your gallery or a link
- **Preview box** that updates with every change

## Where tags show up

| Place | Display |
|---|---|
| Chat | Right behind the name, in Discord's own tag style |
| Member and friend lists | Full tag with outline |
| Profiles | Full tag next to the name |
| Menu and preview | Full tag with outline |

## Good to know

- In the chat, Long Tags uses Discord's own tag. Discord does not draw **outlines** there, and icons from the library or your own image appear **right before** the tag instead of inside it. The check mark sits inside.
- New tags from other users load about every 90 seconds. **Status > Sync now** loads them instantly.
- Your tag slot is tied to your device. Copy your **backup key** in Status and keep it private. After reinstalling or on a new phone, paste it there to get your tags back.

## Privacy

Long Tags runs on its own server that only stores what is needed to show the tags:

| Path | Content |
|---|---|
| `tags/<discord id>` | The tag you currently wear |
| `icons/<discord id>` | Your own image, if you uploaded one |
| `users/<id>/saved` | Your saved tags, only readable by you |

No token, no messages, no passwords. Server rules make sure everyone can only change their own tag.

## Credits

Made by **S1paQ**. Icons: [Lucide](https://lucide.dev) (ISC license). Bugs and ideas are welcome as an [issue](https://github.com/s1paqcode/Long-Tags/issues).
