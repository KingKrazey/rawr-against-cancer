# RAWR Against Cancer

OBS progress bar and donation alerts for the RAWR fundraiser. Resize either source in OBS as needed.

## OBS setup

Add two **Browser** sources. Use https://rawr-against-cancer.kingkrazey.workers.dev with the paths below.

| Source | Path | Width | Height |
|---|---|---:|---:|
| Progress | `/index.html` | 800 | 180 |
| Alerts | `/alerts.html` | 760 | 220 |

Untick **Shutdown source when not visible** and **Refresh browser when scene becomes active**. Alerts are silent, hidden until a new donation and last about seven seconds. Use one alert source across scenes (Add Existing). Keep OBS running to receive alerts.

### Test without donating

Add `?test=1` to either URL and refresh the source. The goal shows £75 / £200 and the alert shows a fictional £25 donation after one second. These are local demos; nothing is submitted to JustGiving or changed for anyone else. Remove `?test=1` before streaming. Test in a private scene.

## !fcancer

Use this community crowdfunding message in each participating channel once cleared by the organiser.

```text
RAWR Against Cancer is raising money to support a fellow community member with medical and associated costs. The funds raised will go directly towards supporting them. Any support, big or small, means the world to us. https://www.justgiving.com/crowdfunding/rawragainstcancer
```

Use one bot per channel, set permissions to everyone and a 30-second cooldown where available.

<details><summary>Streamer.bot</summary>

1. Commands > right-click > Add. Name: `RAWR Against Cancer`. Command: `!fcancer`. Basic, Exact, case sensitive off, Twitch Message enabled. Set global cooldown to 30 seconds.
2. Actions > add an action called `RAWR Against Cancer`.
3. Under Triggers, right-click > Core > Commands > Command Triggered. Select the command.
4. Under Sub-Actions, right-click > Twitch > Chat > Send Message to Channel. Paste the message above and save.
5. Type `!fcancer` in chat. For YouTube or Kick, enable the relevant command source and add the corresponding platform send-message action, with platform-specific filtering if needed.

[Commands](https://docs.streamer.bot/guide/core/commands) | [Send Message](https://docs.streamer.bot/api/sub-actions/twitch/chat/send-message-to-channel)
</details>

<details><summary>StreamElements</summary>

As broadcaster or authorised mod, enter `!command add !fcancer ` followed by the message above. Then enter `!command options !fcancer -cd 30 -level 100`. Use `!command edit !fcancer ` if it already exists.

[Docs](https://docs.streamelements.com/chatbot/commands/default/command)
</details>

<details><summary>Nightbot</summary>

As broadcaster or authorised mod, enter `!commands add !fcancer -ul=everyone -cd=30 ` followed by the message. Use `!commands edit !fcancer ` if it already exists.

[Docs](https://docs.nightbot.tv/commands/commands)
</details>

<details><summary>Streamlabs Cloudbot</summary>

Dashboard > Cloudbot > Commands > Custom > Add Custom Command. Enter `!fcancer`, paste the response, set permissions to everyone and save. Enable Cloudbot and check it has joined chat.

[Docs](https://support.streamlabs.com/hc/en-us/articles/50635570817435-Quick-Guide-Setting-Up-Streamlabs-Cloudbot)
</details>

<details><summary>Fossabot</summary>

Dashboard > Commands > Create. Name: `!fcancer`. Paste the response, choose Say, leave roles empty for everyone, set global cooldown to 30 seconds and save.

[Docs](https://github.com/fossadev/fossabot-docs/blob/main/docs/commands/custom-commands.mdx)
</details>

<details><summary>Moobot</summary>

Dashboard > Commands > Custom commands. Create `!fcancer`, enter the response and save. Make sure the bot has joined chat.

[Docs](https://moo.bot/docs/custom-twitch-bot-chat-commands)
</details>

<details><summary>Mix It Up</summary>

Create a Chat Command called RAWR Against Cancer, with `fcancer` as the chat trigger (the bot uses `!` by default). Set minimum user to everyone and a 30-second cooldown. Add a Chat action, paste the response and save.

[Commands](https://mixitup.bot/docs/chat/chat-commands) | [Chat action](https://mixitup.bot/docs/actions/chat-action)
</details>

<details><summary>Firebot</summary>

Triggers > Commands > New Custom Command. In Simple Mode set trigger to `!fcancer`, permissions to Everyone, global cooldown to 30 seconds and Response Text to the message. Save.

[Docs](https://docs.firebot.app/v5/core/commands)
</details>

## Rebel controller

Open `/admin` and sign in with the shared Rebel login. Use **Open JustGiving** to check the latest total. Enter that full figure and the target each time. Record only the public name and amount. Leave hidden details blank. Give every donation a consistent reference, such as `jg-0001` for the oldest. Untick the alert when entering existing donations. Corrections and removals are silent. If another Rebel saves first, reload and check their entry before retrying.

Updates go out as soon as a Rebel saves. The controller uses manual verification of the fundraiser. A new overlay receives the current total silently. An overlay reconnecting after an interruption catches up on new donations.

## Hosting

Cloudflare Workers serves the widgets. One SQLite-backed Durable Object stores the ledger and pushes updates to connected overlays. Deploy from main with Wrangler and set the Worker secret `REBEL_PASSWORD`. Use Node 24 and `npm test` for local checks. Keep the password in Cloudflare Secrets. The shared username is `RAWRRebel`.