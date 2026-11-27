/**
 * YouTube Ad Shield - Ultra-Smooth Content Script
 * 
 * Safely eliminates YouTube video ads with zero-delay transition,
 * dispatches instant completion events, triggers main-world player skipAd,
 * and hides all ad visuals so posters never flash on screen.
 */

(function () {
    'use strict';

    // Default configuration
    let settings = {
        enabled: true,
        skipVideoAds: true,
        muteVideoAds: true,
        blockBanners: true,
        bypassAntiAdblock: true,
        adSpeed: 16.0
    };

    // Tracking state
    let isAdActive = false;
    let originalPlaybackRate = 1.0;
    let customUnlockedRate = null;
    let originalMuted = false;
    let restoreRateUntil = 0;
    const PREMIUM_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 101 20" focusable="false" aria-hidden="true" style="pointer-events:none;display:block;width:101px;height:20px;"><g><path d="M14.4848 20C14.4848 20 23.5695 20 25.8229 19.4C27.0917 19.06 28.0459 18.08 28.3808 16.87C29 14.65 29 9.98 29 9.98C29 9.98 29 5.34 28.3808 3.14C28.0459 1.9 27.0917 0.94 25.8229 0.61C23.5695 0 14.4848 0 14.4848 0C14.4848 0 5.42037 0 3.17711 0.61C1.9286 0.94 0.954148 1.9 0.59888 3.14C0 5.34 0 9.98 0 9.98C0 9.98 0 14.65 0.59888 16.87C0.954148 18.08 1.9286 19.06 3.17711 19.4C5.42037 20 14.4848 20 14.4848 20Z" fill="#FF0033"></path><path d="M19 10L11.5 5.75V14.25L19 10Z" fill="white"></path></g><g fill="currentColor"><path d="M32.1819 2.10016V18.9002H34.7619V12.9102H35.4519C38.8019 12.9102 40.5619 11.1102 40.5619 7.57016V6.88016C40.5619 3.31016 39.0019 2.10016 35.7219 2.10016H32.1819ZM37.8619 7.63016C37.8619 10.0002 37.1419 11.0802 35.4019 11.0802H34.7619V3.95016H35.4519C37.4219 3.95016 37.8619 4.76016 37.8619 7.13016V7.63016Z"></path><path d="M41.982 18.9002H44.532V10.0902C44.952 9.37016 45.992 9.05016 47.302 9.32016L47.462 6.33016C47.292 6.31016 47.142 6.29016 47.002 6.29016C45.802 6.29016 44.832 7.20016 44.342 8.86016H44.162L43.952 6.54016H41.982V18.9002Z"></path><path d="M55.7461 11.5002C55.7461 8.52016 55.4461 6.31016 52.0161 6.31016C48.7861 6.31016 48.0661 8.46016 48.0661 11.6202V13.7902C48.0661 16.8702 48.7261 19.1102 51.9361 19.1102C54.4761 19.1102 55.7861 17.8402 55.6361 15.3802L53.3861 15.2602C53.3561 16.7802 53.0061 17.4002 51.9961 17.4002C50.7261 17.4002 50.6661 16.1902 50.6661 14.3902V13.5502H55.7461V11.5002ZM51.9561 7.97016C53.1761 7.97016 53.2661 9.12016 53.2661 11.0702V12.0802H50.6661V11.0702C50.6661 9.14016 50.7461 7.97016 51.9561 7.97016Z"></path><path d="M60.1945 18.9002V8.92016C60.5745 8.39016 61.1945 8.07016 61.7945 8.07016C62.5645 8.07016 62.8445 8.61016 62.8445 9.69016V18.9002H65.5045L65.4845 8.93016C65.8545 8.37016 66.4845 8.04016 67.1045 8.04016C67.7745 8.04016 68.1445 8.61016 68.1445 9.69016V18.9002H70.8045V9.49016C70.8045 7.28016 70.0145 6.27016 68.3445 6.27016C67.1845 6.27016 66.1945 6.69016 65.2845 7.67016C64.9045 6.76016 64.1545 6.27016 63.0845 6.27016C61.8745 6.27016 60.7345 6.79016 59.9345 7.76016H59.7845L59.5945 6.54016H57.5445V18.9002H60.1945Z"></path><path d="M74.0858 4.97016C74.9858 4.97016 75.4058 4.67016 75.4058 3.43016C75.4058 2.27016 74.9558 1.91016 74.0858 1.91016C73.2058 1.91016 72.7758 2.23016 72.7758 3.43016C72.7758 4.67016 73.1858 4.97016 74.0858 4.97016ZM72.8658 18.9002H75.3958V6.54016H72.8658V18.9002Z"></path><path d="M79.9516 19.0902C81.4116 19.0902 82.3216 18.4802 83.0716 17.3802H83.1816L83.2916 18.9002H85.2816V6.54016H82.6416V16.4702C82.3616 16.9602 81.7116 17.3202 81.1016 17.3202C80.3316 17.3202 80.0916 16.7102 80.0916 15.6902V6.54016H77.4616V15.8102C77.4616 17.8202 78.0416 19.0902 79.9516 19.0902Z"></path><path d="M90.0031 18.9002V8.92016C90.3831 8.39016 91.0031 8.07016 91.6031 8.07016C92.3731 8.07016 92.6531 8.61016 92.6531 9.69016V18.9002H95.3131L95.2931 8.93016C95.6631 8.37016 96.2931 8.04016 96.9131 8.04016C97.5831 8.04016 97.9531 8.61016 97.9531 9.69016V18.9002H100.613V9.49016C100.613 7.28016 99.8231 6.27016 98.1531 6.27016C96.9931 6.27016 96.0031 6.69016 95.0931 7.67016C94.7131 6.76016 93.9631 6.27016 92.8931 6.27016C91.6831 6.27016 90.5431 6.79016 89.7431 7.76016H89.5931L89.4031 6.54016H87.3531V18.9002H90.0031Z"></path></g></svg>`;
    let processedAdElements = new WeakSet();
    let currentVideo = null;
    let playerObserver = null;
    let watchdogTimer = null;

    function isExtensionContextValid() {
        try {
            return Boolean(typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id);
        } catch (e) {
            return false;
        }
    }

    function teardown() {
        if (watchdogTimer) {
            clearInterval(watchdogTimer);
            watchdogTimer = null;
        }
        if (playerObserver) {
            playerObserver.disconnect();
            playerObserver = null;
        }
    }

    function syncBridgeSettings() {
        window.dispatchEvent(new CustomEvent('yt-adshield-settings', {
            detail: {
                enabled: settings.enabled,
                skipVideoAds: settings.skipVideoAds,
                muteVideoAds: settings.muteVideoAds,
                adSpeed: settings.adSpeed
            }
        }));
    }

    // Load initial settings
    if (isExtensionContextValid()) {
        try {
            chrome.storage.local.get(['settings'], (result) => {
                if (!isExtensionContextValid()) return;
                if (result && result.settings) {
                    settings = { ...settings, ...result.settings };
                }
                syncBridgeSettings();
                init();
            });
        } catch (e) {
            teardown();
        }
    }

    // Listen for setting updates from the popup in real time
    if (isExtensionContextValid()) {
        try {
            chrome.storage.onChanged.addListener((changes, areaName) => {
                if (!isExtensionContextValid()) {
                    teardown();
                    return;
                }
                if (areaName === 'local' && changes.settings) {
                    settings = { ...settings, ...changes.settings.newValue };
                    syncBridgeSettings();
                    if (!settings.enabled && isAdActive && currentVideo) {
                        currentVideo.playbackRate = originalPlaybackRate;
                        currentVideo.muted = originalMuted;
                        isAdActive = false;
                    }
                }
            });
        } catch (e) {
            teardown();
        }
    }

    // Record stats when MAIN world bridge proactively strips ad payloads
    window.addEventListener('yt-adshield-ad-blocked', () => {
        if (!isExtensionContextValid()) {
            teardown();
            return;
        }
        if (settings.enabled && settings.skipVideoAds) {
            recordStat('video', 1, 15);
        }
    });

    /**
     * Increment stats safely in chrome.storage.local
     */
    function recordStat(type, count = 1, extraSecs = 0) {
        if (!isExtensionContextValid()) {
            teardown();
            return;
        }
        try {
            chrome.storage.local.get(['stats'], (result) => {
                if (!isExtensionContextValid()) {
                    teardown();
                    return;
                }
                const stats = (result && result.stats) || { videoAdsSkipped: 0, bannersBlocked: 0, timeSavedSec: 0 };
                if (type === 'video') {
                    stats.videoAdsSkipped += count;
                    stats.timeSavedSec += (extraSecs > 0 ? Math.round(extraSecs) : 15);
                } else if (type === 'banner') {
                    stats.bannersBlocked += count;
                }
                try {
                    chrome.storage.local.set({ stats });
                } catch (e) {
                    teardown();
                }
            });
        } catch (e) {
            teardown();
        }
    }

    /**
     * Check if a video ad is currently active in the YouTube player
     */
    function isVideoAdShowing(player) {
        if (!player) return false;
        
        if (player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting')) {
            return true;
        }

        const adIndicators = [
            '.ytp-ad-player-overlay',
            '.ytp-ad-text',
            '.ytp-ad-preview-container',
            '.ytp-ad-survey',
            '.ytp-ad-module:not(:empty)',
            '.ytp-ad-player-overlay-skip-or-preview'
        ];

        for (const selector of adIndicators) {
            if (player.querySelector(selector)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Automatically search and click any active skip button
     */
    function clickSkipButtons() {
        const skipSelectors = [
            '.ytp-skip-ad-button',
            '.ytp-ad-skip-button-modern',
            '.ytp-ad-skip-button',
            '.ytp-ad-skip-button-slot button',
            '.ytp-ad-skip-button-container button',
            '.ytp-ad-preview-container button',
            '.ytp-ad-overlay-close-button'
        ];

        for (const selector of skipSelectors) {
            const buttons = document.querySelectorAll(selector);
            for (const btn of buttons) {
                if (btn && !btn.disabled && btn.getAttribute('aria-hidden') !== 'true' && typeof btn.click === 'function') {
                    btn.click();
                    btn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * Restore user's playback rate and notify MAIN world player bridge
     */
    function restoreUserPlaybackRate(video) {
        if (!video || !isFinite(originalPlaybackRate) || originalPlaybackRate <= 0 || originalPlaybackRate >= 4) return;
        if (Math.abs(video.playbackRate - originalPlaybackRate) > 0.01) {
            video.playbackRate = originalPlaybackRate;
        }
        window.dispatchEvent(new CustomEvent('yt-adshield-restore-rate', {
            detail: { rate: originalPlaybackRate }
        }));
    }

    /**
     * Core handler for in-player video advertisements
     */
    function handleVideoAds() {
        if (!settings.enabled || !settings.skipVideoAds) return;

        const player = document.getElementById('movie_player') || document.querySelector('.html5-video-player');
        const video = document.querySelector('video');

        if (!player || !video) return;

        // Maintain video reference & listeners
        if (currentVideo !== video) {
            currentVideo = video;
            attachVideoListeners(video);
        }

        const adShowing = isVideoAdShowing(player);

        if (adShowing) {
            if (!isAdActive) {
                // Beginning of advertisement: keep previously tracked non-ad rate if valid
                isAdActive = true;
                restoreRateUntil = 0;
                if (video.playbackRate > 0 && video.playbackRate < 4 && video.playbackRate !== 1.0) {
                    originalPlaybackRate = video.playbackRate;
                }
                originalMuted = video.muted;
            }

            // 1. Instantly silence the ad
            if (settings.muteVideoAds && !video.muted) {
                video.muted = true;
            }

            // 2. Trigger Main-World player.skipAd() via custom bridge event
            window.dispatchEvent(new CustomEvent('yt-adshield-skip'));

            // 3. Accelerate ad to max speed
            if (video.playbackRate !== settings.adSpeed) {
                try {
                    video.playbackRate = settings.adSpeed;
                } catch (e) {
                    video.playbackRate = 8.0;
                }
            }

            // 4. Advance time & trigger the ended event so the player does NOT hang on the last frame
            if (isFinite(video.duration) && video.duration > 0) {
                video.currentTime = video.duration;
                video.dispatchEvent(new Event('ended', { bubbles: true }));
            }

            // 5. Instantly click skip buttons
            clickSkipButtons();

            // 6. Ensure playback is active so the player finishes the ad immediately
            if (video.paused) {
                video.play().catch(() => {});
            }

        } else if (isAdActive) {
            // End of advertisement - transition back to normal video
            const adDuration = isFinite(video.duration) ? video.duration : 15;
            isAdActive = false;
            restoreRateUntil = Date.now() + 800;

            // Restore user's original playback speed and sound
            restoreUserPlaybackRate(video);
            video.muted = originalMuted;

            // Ensure main content plays smoothly immediately
            if (video.paused) {
                video.play().catch(() => {});
            }

            // Record statistical achievement
            recordStat('video', 1, adDuration);
        } else {
            // Normal playback: keep user's legitimate rate & mute state up to date
            if (customUnlockedRate && Math.abs(video.playbackRate - customUnlockedRate) > 0.01) {
                video.playbackRate = customUnlockedRate;
                window.dispatchEvent(new CustomEvent('yt-adshield-set-custom-rate', {
                    detail: { rate: customUnlockedRate }
                }));
            } else if (Date.now() < restoreRateUntil) {
                if (originalPlaybackRate !== 1.0 && Math.abs(video.playbackRate - originalPlaybackRate) > 0.01) {
                    restoreUserPlaybackRate(video);
                }
            } else if (video.playbackRate > 0 && video.playbackRate < 4) {
                originalPlaybackRate = video.playbackRate;
                originalMuted = video.muted;
            }
        }
    }

    /**
     * Keep playback speed and mute locked during ads,
     * and preserve/restore the user's normal playback rate.
     */
    function attachVideoListeners(video) {
        if (!video || video.__adshield_attached) return;
        video.__adshield_attached = true;

        video.addEventListener('ratechange', () => {
            if (!settings.enabled) return;

            if (isAdActive) {
                if (video.playbackRate !== settings.adSpeed) {
                    video.playbackRate = settings.adSpeed;
                }
                return;
            }

            const player = document.getElementById('movie_player') || document.querySelector('.html5-video-player');
            if (isVideoAdShowing(player)) return;

            if (Date.now() < restoreRateUntil && originalPlaybackRate !== 1.0 && video.playbackRate === 1.0) {
                restoreUserPlaybackRate(video);
                return;
            }

            if (customUnlockedRate && Math.abs(video.playbackRate - customUnlockedRate) > 0.01) {
                video.playbackRate = customUnlockedRate;
                return;
            }

            if (video.playbackRate > 0 && video.playbackRate < 4) {
                originalPlaybackRate = video.playbackRate;
            }
        });

        video.addEventListener('playing', () => {
            if (settings.enabled && !isAdActive && Date.now() < restoreRateUntil && originalPlaybackRate !== 1.0) {
                restoreUserPlaybackRate(video);
            }
        });

        video.addEventListener('volumechange', () => {
            if (settings.enabled && isAdActive && settings.muteVideoAds && !video.muted) {
                video.muted = true;
            }
        });

        // If the player pauses on the ad, force it to resume so it finishes immediately
        video.addEventListener('pause', () => {
            if (settings.enabled && isAdActive) {
                video.play().catch(() => {});
            }
        });
    }

    /**
     * Automatically neutralize anti-adblock enforcement dialogs & backdrops
     */
    function neutralizeAntiAdblock() {
        if (!settings.enabled || !settings.bypassAntiAdblock) return;

        const dialogs = document.querySelectorAll(`
            ytd-enforcement-message-view-model,
            tp-yt-paper-dialog:has(ytd-enforcement-message-view-model),
            ytd-popup-container:has(ytd-enforcement-message-view-model),
            ytmusic-popup-container:has(ytd-enforcement-message-view-model)
        `);

        if (dialogs.length > 0) {
            dialogs.forEach((dialog) => {
                const dismissBtn = dialog.querySelector('#dismiss-button, button[aria-label="Dismiss"], yt-button-renderer#dismiss-button');
                if (dismissBtn) {
                    dismissBtn.click();
                }
                dialog.remove();
            });

            const backdrops = document.querySelectorAll('tp-yt-iron-overlay-backdrop');
            backdrops.forEach(b => b.remove());

            document.body.style.setProperty('overflow-y', 'auto', 'important');
            document.documentElement.style.setProperty('overflow-y', 'auto', 'important');

            const video = document.querySelector('video');
            if (video && video.paused) {
                video.play().catch(() => {});
            }
        }

        // Hide "Experiencing interruptions?" toast/notification banners
        const toasts = document.querySelectorAll('tp-yt-paper-toast, yt-notification-action-renderer, ytd-notification-action-renderer');
        toasts.forEach((toast) => {
            if (toast.textContent && /experiencing interruptions/i.test(toast.textContent)) {
                toast.style.setProperty('display', 'none', 'important');
                toast.remove();
            }
        });

        // Dismiss YouTube Premium speed upsell dialog if triggered (never remove ytd-popup-container itself)
        const upsellDialogs = document.querySelectorAll('tp-yt-paper-dialog, yt-upsell-dialog-renderer');
        upsellDialogs.forEach((dialog) => {
            if (dialog.textContent && /faster playback speeds/i.test(dialog.textContent)) {
                const notNowBtn = Array.from(dialog.querySelectorAll('button, yt-button-renderer')).find(
                    (b) => /not now/i.test(b.textContent || '')
                );
                if (notNowBtn) notNowBtn.click();
                dialog.remove();
                document.querySelectorAll('tp-yt-iron-overlay-backdrop').forEach((b) => b.remove());
                const video = document.querySelector('video');
                if (video && video.paused) {
                    video.play().catch(() => {});
                }
            }
        });
    }

    /**
     * Clean up banner ad elements and record stats
     */
    function cleanBannerAds() {
        if (!settings.enabled || !settings.blockBanners) return;

        const adSelectors = [
            'ytd-ad-slot-renderer',
            'ytd-in-feed-ad-layout-renderer',
            '#masthead-ad',
            'ytd-banner-promo-renderer',
            'ytd-promoted-sparkles-web-renderer',
            'ytd-promoted-video-renderer',
            'ytd-compact-promoted-video-renderer',
            '#player-ads',
            'ytd-statement-banner-renderer',
            'yt-mealbar-promo-renderer',
            'ytmusic-mealbar-promo-renderer',
            'ytmusic-statement-banner-renderer'
        ];

        let newBlockedCount = 0;

        for (const selector of adSelectors) {
            const elements = document.querySelectorAll(selector);
            elements.forEach((el) => {
                if (!processedAdElements.has(el)) {
                    processedAdElements.add(el);
                    newBlockedCount++;
                    el.style.setProperty('display', 'none', 'important');
                }
            });
        }

        if (newBlockedCount > 0) {
            recordStat('banner', newBlockedCount);
        }
    }

    /**
     * Set or clear an unlocked playback speed (> 2x up to 3x)
     */
    function setCustomThreeXRate(rateOrEnabled) {
        const video = document.querySelector('video');
        const rate = rateOrEnabled === true ? 3.0 : (typeof rateOrEnabled === 'number' ? rateOrEnabled : null);
        if (rate && isFinite(rate) && rate > 0 && rate <= 3.0) {
            customUnlockedRate = rate;
            originalPlaybackRate = rate;
            if (video && !isAdActive) {
                video.playbackRate = rate;
            }
            window.dispatchEvent(new CustomEvent('yt-adshield-set-custom-rate', {
                detail: { rate }
            }));
        } else {
            customUnlockedRate = null;
            window.dispatchEvent(new CustomEvent('yt-adshield-set-custom-rate', {
                detail: { rate: null }
            }));
        }
    }

    /**
     * Read the current numeric speed from the modern speed panel's live readout (e.g. "2.50x" -> 2.5)
     */
    function readPanelSpeed(panel, slider) {
        const candidates = panel.querySelectorAll('div, span');
        for (const el of candidates) {
            if (el.children.length === 0) {
                const m = (el.textContent || '').trim().match(/^(\d+\.\d{2})x$/i);
                if (m) return parseFloat(m[1]);
            }
        }
        if (slider) {
            const raw = slider.tagName === 'INPUT' ? slider.value : slider.getAttribute('aria-valuenow');
            const parsed = parseFloat(raw);
            if (isFinite(parsed) && parsed > 0) return parsed;
        }
        return null;
    }

    /**
     * Hide Premium "P" badges inside the speed panel (both on 3.0 pill and next to 3.00x readout)
     */
    function hideSpeedPanelPremiumBadges(panel, btn3) {
        btn3.querySelectorAll('svg, img, .ytp-premium-badge, [class*="premium"], [class*="badge"]').forEach((badge) => {
            if (badge.style.display !== 'none') {
                badge.style.setProperty('display', 'none', 'important');
            }
        });
        for (const child of Array.from(btn3.children)) {
            const cText = (child.textContent || '').trim();
            if ((!(/3(\.0+)?/i.test(cText)) || child.tagName === 'SVG') && child.style.display !== 'none') {
                child.style.setProperty('display', 'none', 'important');
            }
        }
        // Hide Premium badge next to the big readout (e.g. [P] 3.00x)
        panel.querySelectorAll('.ytp-premium-badge, [class*="premium-badge"], [class*="speed-badge"]').forEach((badge) => {
            if (badge.style.display !== 'none') {
                badge.style.setProperty('display', 'none', 'important');
            }
        });
    }

    /**
     * Unlock 3.0x pill and keep YouTube's speed slider synchronized up to 3.0x
     */
    function unlockModernSpeedPanel(settingsMenu) {
        const panels = settingsMenu.querySelectorAll('.ytp-panel');
        panels.forEach((panel) => {
            const buttons = Array.from(panel.querySelectorAll('button, [role="button"], [tabindex="0"]'));
            if (buttons.length < 3) return;

            let btn2 = null;
            let btn3 = null;
            let btnPlus = null;
            let btnMinus = null;

            for (const btn of buttons) {
                const txt = (btn.textContent || '').replace(/\s+/g, ' ').trim();
                const aria = (btn.getAttribute('aria-label') || '').trim();
                if (/^2(\.0+)?x?$/i.test(txt)) btn2 = btn;
                if (btn.dataset.adshieldRate === '3' || /(^|\s)3(\.0+)?x?$/i.test(txt)) btn3 = btn;
                if (txt === '+' || /increase/i.test(aria)) btnPlus = btn;
                if (txt === '-' || txt === '−' || /decrease/i.test(aria)) btnMinus = btn;
            }

            if (!btn2 || !btn3) return;

            hideSpeedPanelPremiumBadges(panel, btn3);

            if (btn3.hasAttribute('aria-disabled')) btn3.removeAttribute('aria-disabled');
            if (btn3.disabled) btn3.disabled = false;
            btn3.style.removeProperty('opacity');
            btn3.style.removeProperty('pointer-events');

            // Wire preset buttons (except 3.0, +, -) to clear custom >2x lock
            for (const btn of buttons) {
                if (btn === btn3 || btn === btnPlus || btn === btnMinus || btn.dataset.adshieldSpeedListener) continue;
                btn.dataset.adshieldSpeedListener = '1';
                btn.addEventListener('click', () => {
                    setCustomThreeXRate(null);
                }, true);
            }

            // Let YouTube's slider move freely; sync video.playbackRate from its live value
            const slider = panel.querySelector('input[type="range"], [role="slider"]');
            if (slider) {
                if (slider.tagName === 'INPUT' && slider.max !== '3') {
                    slider.max = '3';
                }
                if (slider.hasAttribute('aria-valuemax') && slider.getAttribute('aria-valuemax') !== '3') {
                    slider.setAttribute('aria-valuemax', '3');
                }
                if (!slider.dataset.adshieldSpeedListener) {
                    slider.dataset.adshieldSpeedListener = '1';
                    const syncFromSlider = () => {
                        setTimeout(() => {
                            const val = readPanelSpeed(panel, slider);
                            if (!isFinite(val)) return;
                            if (val > 2.0 && val <= 3.0) {
                                if (!customUnlockedRate || Math.abs(customUnlockedRate - val) > 0.005) {
                                    setCustomThreeXRate(val);
                                }
                            } else if (val <= 2.0 && customUnlockedRate) {
                                setCustomThreeXRate(null);
                                const video = document.querySelector('video');
                                if (video && !isAdActive) video.playbackRate = val;
                            }
                        }, 0);
                    };
                    slider.addEventListener('input', syncFromSlider, true);
                    slider.addEventListener('change', syncFromSlider, true);
                    slider.addEventListener('pointermove', syncFromSlider, true);
                    slider.addEventListener('pointerup', syncFromSlider, true);
                    slider.addEventListener('mouseup', syncFromSlider, true);
                }
            }

            // Continuously keep video.playbackRate matched to the panel's displayed speed
            const liveVal = readPanelSpeed(panel, slider);
            if (isFinite(liveVal)) {
                if (liveVal > 2.0 && liveVal <= 3.0) {
                    if (!customUnlockedRate || Math.abs(customUnlockedRate - liveVal) > 0.005) {
                        setCustomThreeXRate(liveVal);
                    }
                } else if (liveVal <= 2.0 && customUnlockedRate) {
                    setCustomThreeXRate(null);
                    const video = document.querySelector('video');
                    if (video && !isAdActive && Math.abs(video.playbackRate - liveVal) > 0.01) {
                        video.playbackRate = liveVal;
                    }
                }
            }

            // Wire "+" and "-" buttons for stepping through 2.0x - 3.0x
            if (btnPlus && !btnPlus.dataset.adshieldWired) {
                btnPlus.dataset.adshieldWired = '1';
                btnPlus.addEventListener('click', (e) => {
                    const video = document.querySelector('video');
                    const cur = customUnlockedRate || (video ? video.playbackRate : 1.0);
                    if (cur >= 2.0) {
                        e.stopImmediatePropagation();
                        e.preventDefault();
                        const next = Math.min(3.0, Math.round((cur + 0.25) * 100) / 100);
                        setCustomThreeXRate(next);
                        updateModernSpeedPanelDisplay(panel, buttons, btn3, next);
                    }
                }, true);
            }

            if (btnMinus && !btnMinus.dataset.adshieldWired) {
                btnMinus.dataset.adshieldWired = '1';
                btnMinus.addEventListener('click', (e) => {
                    if (customUnlockedRate && customUnlockedRate > 2.0) {
                        e.stopImmediatePropagation();
                        e.preventDefault();
                        const next = Math.max(2.0, Math.round((customUnlockedRate - 0.25) * 100) / 100);
                        if (next <= 2.0) {
                            setCustomThreeXRate(null);
                            const video = document.querySelector('video');
                            if (video && !isAdActive) video.playbackRate = next;
                            updateModernSpeedPanelDisplay(panel, buttons, btn3, next);
                        } else {
                            setCustomThreeXRate(next);
                            updateModernSpeedPanelDisplay(panel, buttons, btn3, next);
                        }
                    }
                }, true);
            }

            if (!btn3.dataset.adshieldWired) {
                btn3.dataset.adshieldWired = '1';
                const blockNative = (e) => {
                    e.stopImmediatePropagation();
                    e.preventDefault();
                };
                const activateThreeX = (e) => {
                    e.stopImmediatePropagation();
                    e.preventDefault();
                    setCustomThreeXRate(3.0);
                    updateModernSpeedPanelDisplay(panel, buttons, btn3, 3.0);
                };
                btn3.addEventListener('pointerdown', blockNative, true);
                btn3.addEventListener('mousedown', blockNative, true);
                btn3.addEventListener('pointerup', blockNative, true);
                btn3.addEventListener('mouseup', blockNative, true);
                btn3.addEventListener('click', activateThreeX, true);
            }
        });
    }

    function updateModernSpeedPanelDisplay(panel, buttons, btn3, rate = 3.0) {
        const formatted = `${rate.toFixed(2)}x`;
        const candidates = panel.querySelectorAll('div, span');
        for (const el of candidates) {
            const txt = (el.textContent || '').trim();
            if (el.children.length === 0 && /^\d+\.\d{2}x$/i.test(txt) && txt !== formatted) {
                el.textContent = formatted;
            }
        }
        const isThreeX = Math.abs(rate - 3.0) < 0.01;
        for (const btn of buttons) {
            if (btn.hasAttribute('aria-pressed')) {
                const want = (isThreeX && btn === btn3) ? 'true' : 'false';
                if (btn.getAttribute('aria-pressed') !== want) {
                    btn.setAttribute('aria-pressed', want);
                }
            }
            if (btn.hasAttribute('aria-checked')) {
                const want = (isThreeX && btn === btn3) ? 'true' : 'false';
                if (btn.getAttribute('aria-checked') !== want) {
                    btn.setAttribute('aria-checked', want);
                }
            }
        }
        const slider = panel.querySelector('input[type="range"], [role="slider"]');
        const rateStr = String(rate);
        if (slider) {
            if (slider.tagName === 'INPUT' && slider.value !== rateStr) {
                slider.value = rateStr;
            } else if (slider.hasAttribute('aria-valuenow') && slider.getAttribute('aria-valuenow') !== rateStr) {
                slider.setAttribute('aria-valuenow', rateStr);
            }
        }
    }

    /**
     * Unlock and inject 3x playback speed in YouTube's player settings menu
     */
    function unlockThreeXSpeed() {
        const settingsMenu = document.querySelector('.ytp-settings-menu');
        if (!settingsMenu || settingsMenu.style.display === 'none') return;

        // Update the parent "Playback speed" row label when custom >2x speed is active
        if (customUnlockedRate && customUnlockedRate > 2.0) {
            const label = `${Number(customUnlockedRate.toFixed(2))}x`;
            const parentItems = settingsMenu.querySelectorAll('.ytp-menuitem[aria-haspopup="true"]');
            parentItems.forEach((row) => {
                const contentEl = row.querySelector('.ytp-menuitem-content');
                const text = contentEl ? contentEl.textContent.trim() : '';
                if (/^(Normal|0\.25|0\.5|0\.75|1\.25|1\.5|1\.75|2(\.\d+)?)x?$/i.test(text) && text !== label) {
                    contentEl.textContent = label;
                }
            });
        }

        // Handle modern Playback speed panel (slider + preset pills including [P] 3.0)
        unlockModernSpeedPanel(settingsMenu);

        // Handle classic Playback speed radio list menu
        const panelMenus = settingsMenu.querySelectorAll('.ytp-panel-menu');
        panelMenus.forEach((menu) => {
            const radioItems = Array.from(menu.querySelectorAll('.ytp-menuitem[role="menuitemradio"]'));
            if (radioItems.length < 4) return;

            let item2 = null;
            let hasHalf = false;
            let item3 = null;

            for (const item of radioItems) {
                const labelEl = item.querySelector('.ytp-menuitem-label');
                const label = labelEl ? labelEl.textContent.trim() : '';
                if (/^0\.5x?$/i.test(label)) hasHalf = true;
                if (/^2(\.0)?x?$/i.test(label)) item2 = item;
                if (item.dataset.adshieldRate === '3' || /^3(\.0)?x?$/i.test(label)) item3 = item;
            }

            if (!hasHalf || !item2) return;

            // Wire standard speed items to clear custom 3x lock when selected
            for (const item of radioItems) {
                if (item === item3 || item.dataset.adshieldSpeedListener) continue;
                item.dataset.adshieldSpeedListener = '1';
                item.addEventListener('click', () => {
                    setCustomThreeXRate(false);
                }, true);
            }

            // Inject or unlock 3x item
            if (!item3) {
                item3 = item2.cloneNode(true);
                item3.dataset.adshieldRate = '3';
                item3.removeAttribute('aria-checked');
                const labelEl = item3.querySelector('.ytp-menuitem-label');
                if (labelEl) {
                    const usesX = /x$/i.test(labelEl.textContent.trim());
                    labelEl.textContent = usesX ? '3x' : '3';
                }
                const extraContent = item3.querySelector('.ytp-menuitem-content');
                if (extraContent) {
                    extraContent.textContent = '';
                }
                item2.insertAdjacentElement('afterend', item3);
            }

            if (!item3.dataset.adshieldWired) {
                item3.dataset.adshieldWired = '1';
                item3.removeAttribute('aria-disabled');
                item3.style.removeProperty('opacity');
                item3.style.removeProperty('pointer-events');

                item3.addEventListener('click', (e) => {
                    e.stopImmediatePropagation();
                    e.preventDefault();
                    setCustomThreeXRate(true);
                    const allItems = menu.querySelectorAll('.ytp-menuitem[role="menuitemradio"]');
                    allItems.forEach((el) => {
                        el.setAttribute('aria-checked', el === item3 ? 'true' : 'false');
                    });
                    // Close settings menu cleanly like a native selection
                    const settingsBtn = document.querySelector('.ytp-settings-button');
                    if (settingsBtn && settingsMenu.style.display !== 'none') {
                        settingsBtn.click();
                    }
                }, true);
            }

            // Keep checkmark synced with 3x state
            if (customUnlockedRate === 3.0) {
                radioItems.forEach((el) => {
                    if (el !== item3 && el.getAttribute('aria-checked') === 'true') {
                        el.setAttribute('aria-checked', 'false');
                    }
                });
                if (item3.getAttribute('aria-checked') !== 'true') {
                    item3.setAttribute('aria-checked', 'true');
                }
            }
        });
    }

    /**
     * Replace YouTube's header logo with the YouTube Premium logo
     */
    function applyPremiumLogo() {
        if (!settings.enabled) return;

        const logoIcons = document.querySelectorAll('ytd-topbar-logo-renderer #logo-icon');
        logoIcons.forEach((logoIcon) => {
            // Hide any native YouTube icon/yoodle children that Polymer/Lit renders
            Array.from(logoIcon.children).forEach((child) => {
                if (!child.classList.contains('adshield-premium-logo') && child.style.display !== 'none') {
                    child.style.setProperty('display', 'none', 'important');
                }
            });

            if (!logoIcon.querySelector('.adshield-premium-logo')) {
                const wrapper = document.createElement('span');
                wrapper.className = 'adshield-premium-logo';
                wrapper.style.cssText = 'display:inline-flex;align-items:center;width:101px;height:20px;';
                wrapper.innerHTML = PREMIUM_LOGO_SVG;
                logoIcon.appendChild(wrapper);
                logoIcon.style.width = '101px';
                logoIcon.style.height = '20px';
                logoIcon.style.display = 'inline-flex';
                logoIcon.style.alignItems = 'center';
            }
        });
    }

    /**
     * Initialize observation and loops
     */
    function init() {
        // High-frequency watchdog interval (30ms) for instant ad skipping
        if (watchdogTimer) clearInterval(watchdogTimer);
        watchdogTimer = setInterval(() => {
            if (!isExtensionContextValid()) {
                teardown();
                return;
            }
            handleVideoAds();
            neutralizeAntiAdblock();
            cleanBannerAds();
            unlockThreeXSpeed();
            applyPremiumLogo();
        }, 30);

        // MutationObserver on the body for rapid DOM changes
        if (playerObserver) playerObserver.disconnect();
        playerObserver = new MutationObserver(() => {
            if (!isExtensionContextValid()) {
                teardown();
                return;
            }
            handleVideoAds();
            neutralizeAntiAdblock();
            cleanBannerAds();
            unlockThreeXSpeed();
            applyPremiumLogo();
        });

        playerObserver.observe(document.body || document.documentElement, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class', 'src']
        });

        // SPA Navigation listeners
        window.addEventListener('yt-navigate-finish', () => {
            if (!isExtensionContextValid()) {
                teardown();
                return;
            }
            handleVideoAds();
            cleanBannerAds();
        });

        window.addEventListener('popstate', () => {
            if (!isExtensionContextValid()) {
                teardown();
                return;
            }
            handleVideoAds();
        });

        // Run immediately
        handleVideoAds();
        cleanBannerAds();
    }

})();
