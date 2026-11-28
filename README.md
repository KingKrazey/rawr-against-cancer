# RAWR Against Cancer

OBS progress bar and donation alerts for the RAWR fundraiser. Resize either source in OBS as needed.

## OBS setup

In OBS, choose **Sources → + → Browser** for each widget. Copy its URL below, paste it into the **URL** field and set the width and height shown.

**Progress bar · 800 × 180**

```text
https://rawr-against-cancer.kingkrazey.workers.dev/index.html
```

**Donation alerts · 760 × 220**

```text
https://rawr-against-cancer.kingkrazey.workers.dev/alerts.html
```

Untick **Shutdown source when not visible** and **Refresh browser when scene becomes active**. Each new donation shows an alert for about seven seconds and plays a short dinosaur roar. To adjust its volume separately, tick **Control audio via OBS** on the alert Browser Source and use its fader in the Audio Mixer. Use one alert source across scenes (Add Existing). Keep OBS running to receive alerts.

### Test without donating

Open the [progress preview](https://rawr-against-cancer.kingkrazey.workers.dev/index.html?test=1) to see £75 of £200, or the [alert preview](https://rawr-against-cancer.kingkrazey.workers.dev/alerts.html?test=1) to see a fictional £25 donation. Both previews run only in the window you open. Use the URLs in the copy boxes above for the stream.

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
