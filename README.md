# 🛡️ YouTube Ad Shield (Personal Edition)

A high-performance, private, and 100% local **Manifest V3 Chrome Extension** engineered specifically to eliminate all YouTube advertisements—including unskippable video ads, pre/mid/post-rolls, homepage mastheads, sponsored cards, and in-feed promos—without triggering YouTube's anti-adblock detection or stuttering.

---

## ⚡ What Was Improved in v1.0.1 (Seamless & Instant Playback)

If you noticed an ad poster/thumbnail freezing for a few seconds before the video played:
1. **Removed Internal YouTube API Blocks:** Blocking `youtube.com/api/stats/ads` previously caused YouTube's player to wait 3-5 seconds for a network timeout before falling back to your video. We now only drop pure external DoubleClick trackers, letting YouTube cleanly transition immediately.
2. **Main-World `player.skipAd()` Bridge:** Added a dedicated script running directly in the webpage execution context (`world: "MAIN"`), allowing direct access to YouTube's native internal `movie_player.skipAd()` API for instant 0-second skipping.
3. **`ended` Event Dispatcher:** Dispatches an immediate `ended` event on the video element so YouTube's state machine instantly recognizes that the ad is complete instead of pausing on the final frame (`1:20 / 1:20`).
4. **Ad Visual Masking:** Injected CSS suppresses the ad video element and in-player CTA overlays while `ad-showing` is active, preventing ad graphics and sale posters from ever appearing on screen.

---

## 🔒 Why This Extension? (Zero-Telemetry & 100% Safe)

Commercial ad blockers on the Chrome Web Store frequently get acquired by analytics firms or inject third-party scripts that monitor browsing habits. 

**YouTube Ad Shield is built strictly for personal privacy:**
- ✅ **Zero External Network Calls:** No remote servers, analytics, or background telemetry.
- ✅ **100% Local Processing:** Every script runs strictly on your machine.
- ✅ **Minimal Permissions:** Only scoped to YouTube (`*://*.youtube.com/*`) and local storage.
- ✅ **Manifest V3 Native:** Fully compliant with Chrome's modern security architecture.

---

## 🚀 How Modern YouTube Ad Blocking Works

### 1. In-Player Video Ad Fast-Forward & Instant Skip (`content.js` & `player_bridge.js`)
* **Detection:** Monitors `#movie_player` and the HTML5 `<video>` element for active advertisement flags (`.ad-showing`, `.ad-interrupting`, `.ytp-ad-player-overlay`).
* **Direct Player Skip:** Invokes `movie_player.skipAd()` in YouTube's main context.
* **Instant Silence:** Instantly mutes the video (`video.muted = true`) so no ad audio plays.
* **16x Acceleration & Event Dispatch:** Pushes playback speed to `16.0x`, jumps to duration, and dispatches the `ended` event.
* **Auto-Skip Clicks:** Queries and clicks `.ytp-ad-skip-button` and `.ytp-ad-skip-button-modern` the millisecond they appear.
* **State Restoration:** Once the ad finishes, seamlessly restores your original volume and playback speed, auto-resuming playback.

### 2. Anti-Adblock Enforcement Neutralizer
* Automatically intercepts and dismisses YouTube's enforcement modals (`<ytd-enforcement-message-view-model>`).
* Removes dark modal overlays (`<tp-yt-iron-overlay-backdrop>`), restores page scrolling, and resumes video playback instantly.

### 3. Zero-Flicker Static Ad Elimination (`adblock.css`)
* Injected at `document_start` to hide banners and promotions before the browser even renders them:
  * In-Player ad video suppression and overlay CTAs
  * Top Homepage Mastheads (`#masthead-ad`, `ytd-banner-promo-renderer`)
  * Search & Feed Sponsored Cards (`ytd-ad-slot-renderer`, `ytd-in-feed-ad-layout-renderer`)
  * Watch Page Companion Ads (`#player-ads`, `#companion`, `.ytp-ad-overlay-container`)
  * Merch shelves and popover shopping overlays.

### 4. Declarative Net Request Tracking Shield (`rules.json`)
* Drops DoubleClick beacons and telemetry endpoints (`*://*.doubleclick.net/*`, `*://*.pagead2.googlesyndication.com/*`) without touching actual video chunk streams.

---

## 📦 How to Reload / Update in Your Browser

1. Open Chrome and go to:
   ```
   chrome://extensions/
   ```
2. Locate **YouTube Ad Shield**.
3. Click the **Reload (circular arrow 🔄)** icon on the extension card.
4. Refresh your YouTube tab (`F5` or `Ctrl+R`) and enjoy instant, smooth ad skipping!

---

## 🎛️ Extension Popup Features

Clicking the extension icon opens the **Glassmorphic Control Center**:
* **Shield Status Indicator:** Live green pulsing status displaying active protection.
* **Master Switch:** Instantly enable/disable ad blocking across all YouTube tabs.
* **Live Stats Counters:**
  * 🎬 **Videos Skipped:** Total number of video ads accelerated and bypassed.
  * 🪟 **Banners Cleaned:** Total number of feed and sidebar ads eliminated.
  * ⏱️ **Time Saved:** Estimated minutes/hours of your life saved from ads.
* **Granular Toggles:**
  * Fast-Forward & Auto-Skip
  * Instant Ad Mute
  * Feed & Banner Cleaner
  * Anti-Adblock Auto-Bypass
* **Reset Stats Button:** Clears counters back to zero at any time.

---

## 🛠️ File Structure

```
YT Ad block extension/
├── manifest.json       # Manifest V3 extension configuration
├── background.js       # Background service worker & badge manager
├── player_bridge.js    # MAIN-world direct movie_player.skipAd API caller
├── content.js          # Video fast-forward, auto-skip & dialog neutralizer
├── adblock.css         # Zero-flicker CSS hiding rules & ad poster mask
├── rules.json          # Declarative Net Request tracking filter rules
├── popup.html          # Modern glassmorphic control center
├── popup.css           # Premium dark theme styling
├── popup.js            # Popup state & live statistics controller
├── create_icons.py     # High-resolution icon generation script
├── icons/              # Extension icons (16px, 32px, 48px, 128px)
└── README.md           # Documentation & installation guide
```
