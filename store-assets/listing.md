# Voltbot: Google Play listing kit (v4.1.0)

Everything you need to fill in Google Play Console, section by section, in the order the
Console asks for it. Text blocks are ready to copy and paste, and character counts are
checked against Play's limits.

All names, characters and artwork are original. Don't mention other games, apps or brands
anywhere in the listing (title, description, keywords or screenshots). Play rejects listings
that reference other products.

---

## 1. Files to upload (Grow → Store presence → Main store listing)

| Play Console field | File | Spec |
|---|---|---|
| App icon | `play-icon-512.png` | 512×512, 32-bit PNG ✅ |
| Feature graphic | `feature-graphic-1024x500.png` | 1024×500, 24-bit PNG ✅ |
| Phone screenshots | `screenshots/phone/01…08-*.png` | 8 images, 1080×1920 (9:16) ✅ (Play allows 2–8) |
| 7-inch / 10-inch tablet screenshots | *(leave empty)* | Optional. The game isn't tuned for tablets yet |

**Phone screenshot order** (the first 3 show in search results, so the strongest go first):
1. `01-home.png`: MEET VOLTBOT
2. `02-city.png`: RACE THE NEON CITY
3. `03-lava.png`: LEAP THE FLAMES
4. `04-frost.png`: DODGE FALLING ICE
5. `05-sky.png`: JUMP THE GAPS
6. `06-overdrive.png`: POWER-UPS & COMBOS
7. `07-bots.png`: UNLOCK 4 BOTS
8. `08-missions.png`: MISSIONS & DAILY BONUS

`screenshots/plain/` holds the same moments without captions or frames (plus Orbit and the
Worlds screen), for the website, social posts or press.

---

## 2. Store listing text

**App name** (≤30)
```
Voltbot: Neon Runner
```

**Short description** (≤80)
```
Neon robot runner: 6 worlds, power-ups & combos. Offline, no ads, no wifi.
```

**Full description** (≤4000)
```
Suit up as Voltbot and race through six glowing worlds! Voltbot is a fast, juicy pixel-art endless runner packed with power-ups, combos, missions and unlockables, and it works 100% offline.

Tap to hop, hold to jump higher, and swipe down to duck under patrol drones. Leap traffic cones and crate stacks, grab glowing energy cells, and skim past danger for close-call bonuses. The longer you survive, the faster it gets. How far can you go?

🌆 SIX WORLDS, EACH WITH ITS OWN DANGER
• Neon City: rooftops that fade from day into a glowing neon night
• Overdrive: a sunset highway at blazing speed, 2× points
• Orbit: low gravity and flying meteors in deep space, 1.5× points
• Lava Forge: fire vents erupt as you approach, 2× points
• Frost Peak: icicles drop from the sky (watch the shadows), 2× points
• Sky Bridge: leap the gaps in a highway above the clouds, 2.5× points

🤖 FOUR BOTS TO UNLOCK
• Volt: the balanced original
• Zip: jet boots for a mid-air double jump
• Brick: heavy plating that survives one hit per run
• Nova: a built-in magnet that pulls in nearby energy cells

⚡ POWER-UPS & COMBOS
• Magnet pulls every cell your way
• Shield absorbs a crash
• 2× Score doubles your distance points
• Chain close calls for a growing bonus multiplier

🎯 MISSIONS, DAILY BONUS & REVIVES
Always three missions to chase, with fresh ones as you complete them. Come back every day to grow your daily bonus streak. Crashed on a great run? Reboot once per run and keep going.

🎨 FIVE PAINT JOBS
Core, Toxic, Sunset, Frost and Gold. Spend the points you earn to customise your bot.

🎮 MADE TO FEEL GOOD
Responsive two-thumb controls, chiptune music and sound effects, particle effects, screen shake, parallax scenery and haptic feedback. Fair by design: every obstacle pattern can be cleared.

📴 TRULY OFFLINE & PRIVATE
No internet required. No ads. No accounts. No in-app purchases. No data collected, ever. Everything stays on your phone.

Made with ♥ by Quadcydle.
```

**Release notes / "What's new"** (≤500)
```
Voltbot 4.1 is here! 🤖
• 3 new worlds: Lava Forge, Frost Peak and Sky Bridge
• Missions with rewards, plus a daily bonus streak
• Revive once per run to keep a great run going
• Chiptune music and sound effects
• Swipe down to duck and two-thumb controls
• 3-2-1 countdown, auto-pause and Android back button support
• Fairer obstacle spacing at high speed
Your progress carries over. Still 100% offline with no ads.
```

---

## 3. Category, tags & contact (Store settings)

- **App or game:** Game
- **Category:** Arcade
- **Tags** (pick up to 5): Endless runner, Arcade, Casual, Offline, Pixel art
- **Email:** hey@dhruvagrawat.com
- **Phone (optional):** 9205252966
- **Website:** https://dino.dhruvagrawat.com
- **Privacy policy URL** (App content → Privacy policy): https://dino.dhruvagrawat.com/privacy

---

## 4. App content (Policy → App content): answer every item

### App access
Choose **"All functionality in my app is available without any access restrictions."**
There are no logins, accounts, codes or paywalls. If the form still asks for instructions,
paste:
```
No login or account is needed. Open the app, tap PLAY to start a run. Tap anywhere to jump (hold to jump higher), swipe down or hold the DUCK button to duck. All worlds and bots are unlocked with points earned by playing; no purchases are involved.
```

### Ads
**No, my app does not contain ads.**

### Content rating (IARC questionnaire)
- Category: **Game**
- Violence: **No.** Robots "crash" into obstacles with no blood, injury or fighting.
- Fear/horror: **No**
- Sexuality or nudity: **No**
- Language/profanity: **No**
- Controlled substances (drugs, alcohol, tobacco): **No**
- Gambling or simulated gambling: **No.** Points are earned by playing only, with no chance-based rewards and no real money.
- User-generated content or user-to-user communication: **No**
- Shares user location: **No**
- Digital purchases: **No**
- Unrestricted internet access/web browsing in app: **No.** The privacy and terms links open the phone's own browser.

Expected result: **Everyone / PEGI 3 / IARC 3+**

### Target audience and content
- **Recommended:** select **13–15, 16–17 and 18+**. This is the fastest route to approval.
- The game is suitable for younger kids too. But if you include **under-13 age groups**,
  Google applies the extra *Families Policy* review. Voltbot already meets its main rules
  (no ads, no data collection, a privacy policy), but review takes longer. You can add
  younger groups later.
- "Could your store listing unintentionally appeal to children?" → **No** if you chose 13+.

### Data safety
- Does your app collect or share any of the required user data types? → **No**
- Result shown to users: **"No data collected"** and **"No data shared with third parties"**
- Follow-up questions (encryption in transit, deletion requests) don't appear once you answer
  "No". Progress is stored only on the device, and uninstalling removes it.

Why that's accurate: the game makes no network requests, has no analytics, ads, crash
reporting or accounts, and stores progress only in local storage on the phone.

### Advertising ID
**No, my app does not use advertising ID.** (The ID permission is blocked in `app.json`, so
the build can't contradict this answer.)

### Other declarations
- Government app: **No** · Financial features: **None** · Health app: **No** ·
  News app: **No**

### Permissions the app requests (for your reference; no declaration form needed)
Only three, all "normal" permissions with no user prompt:
`INTERNET`, `VIBRATE` (haptics), `MODIFY_AUDIO_SETTINGS` (sound).
Microphone, storage, "display over other apps", foreground service and advertising ID
are all explicitly blocked in `mobile/app.json`.

---

## 5. Testing before production

### Closed testing (if your developer account is a new personal account)
New **personal** developer accounts must run a **closed test with at least 12 testers who
stay opted in for 14 days in a row** before they can apply for production access. Check
**Dashboard → "Apply for production"** to see if this applies to you and to get the current numbers.

Steps:
1. **Testing → Closed testing → Create track**, then upload the `.aab` from
   `eas build -p android --profile production`.
2. Add testers by email list or Google Group, and share the opt-in link.
3. Keep at least 12 testers opted in for 14 days, then apply for production.

**Message to send testers:**
```
Hey! I'm launching my game Voltbot on Google Play and need testers for 14 days 🙏
1) Join the test: <paste your opt-in link>
2) Install Voltbot from the Play Store page that opens
3) Please keep it installed for 14 days and play a few runs when you can
It's a free neon robot runner, offline, no ads, no sign-up. Thank you!
```

**Testing instructions for testers ("what to test"):**
```
Thanks for testing Voltbot! Please try:
• Play a few runs in NEON CITY: tap to hop, hold to jump higher, swipe down or hold DUCK to duck
• Try jumping with one thumb while holding DUCK with the other
• Earn points and unlock another world (WORLDS) and bot (SHOP)
• Pause mid-run, and switch away from the app and back (it should auto-pause)
• Crash with enough points to see the REVIVE offer
• Claim the DAILY BONUS and check MISSIONS
• Toggle sound/music/vibration in Settings (⚙)
Tell me anything that felt unfair, confusing, slow or broken, plus your phone model. Screenshots help!
```

### Before you hit "Send for review": checklist
- [ ] Build with `eas build -p android --profile production` (version **4.1.0**)
- [ ] Install the build on a real phone and play each world once
- [ ] Upload the icon, feature graphic and 8 phone screenshots
- [ ] Paste the title, short and full description and release notes
- [ ] Complete every App content item above (all must show a green tick)
- [ ] Privacy policy URL opens and says "Voltbot"
- [ ] Update the website's APK download link to the new build (it still points to the old
      v2.0.2 build, which is the old dino version), or remove the link
- [ ] If the earlier IP rejection is still open, reply to it with the appeal note below

### Note for the earlier rejection (Policy status → appeal or reply)
```
Thank you for the review. We have fully rebranded the app to address the intellectual property concern. It is now "Voltbot", an original game with all-new name, logo, characters (robots), obstacles, worlds, artwork, music and store listing. No third-party names, characters, logos or assets are used, and the listing no longer references any other product. Please re-review the updated version 4.1.0.
```

---

## 6. Brand reference

| Role | Hex |
|------|-----|
| Primary (electric violet) | `#7c5cff` |
| Accent (cyan glow) | `#2ee6d6` |
| Background (midnight) | `#0f0c24` |
| Gold (points) | `#ffc933` |
| Pink | `#ff4fd8` |

- **Tagline:** jump • dash • glow
- **Developer name:** Quadcydle · **Legal/author:** Dhruv Agarwat
- **Package ID:** `com.dhruvagrawat.dinodash` (unchanged, so existing EAS signing keeps working; it isn't shown on the listing)
