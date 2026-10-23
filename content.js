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
    let originalMuted = false;
    let processedAdElements = new WeakSet();
    let currentVideo = null;
    let playerObserver = null;
    let watchdogTimer = null;

    // Load initial settings
    chrome.storage.local.get(['settings'], (result) => {
        if (result && result.settings) {
            settings = { ...settings, ...result.settings };
        }
        init();
    });

    // Listen for setting updates from the popup in real time
    chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName === 'local' && changes.settings) {
            settings = { ...settings, ...changes.settings.newValue };
            if (!settings.enabled && isAdActive && currentVideo) {
                currentVideo.playbackRate = originalPlaybackRate;
                currentVideo.muted = originalMuted;
                isAdActive = false;
            }
        }
    });

    /**
     * Increment stats safely in chrome.storage.local
     */
    function recordStat(type, count = 1, extraSecs = 0) {
        chrome.storage.local.get(['stats'], (result) => {
            const stats = result.stats || { videoAdsSkipped: 0, bannersBlocked: 0, timeSavedSec: 0 };
            if (type === 'video') {
                stats.videoAdsSkipped += count;
                stats.timeSavedSec += (extraSecs > 0 ? Math.round(extraSecs) : 15);
            } else if (type === 'banner') {
                stats.bannersBlocked += count;
            }
            chrome.storage.local.set({ stats });
        });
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
            '.ytp-ad-skip-button',
            '.ytp-ad-skip-button-modern',
            '.ytp-skip-ad-button',
            '.ytp-ad-skip-button-slot',
            'button.ytp-ad-skip-button',
            '.ytp-ad-overlay-close-button',
            '.ytp-ad-preview-container button',
            '.ytp-ad-skip-button-container button'
        ];

        for (const selector of skipSelectors) {
            const btn = document.querySelector(selector);
            if (btn && typeof btn.click === 'function') {
                btn.click();
                return true;
            }
        }
        return false;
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
                // Beginning of advertisement
                isAdActive = true;
                // Preserve user's legitimate rate and mute state
                originalPlaybackRate = (video.playbackRate && video.playbackRate < 4) ? video.playbackRate : 1.0;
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
            }
            video.dispatchEvent(new Event('ended', { bubbles: true }));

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

            // Restore user's original playback speed
            video.playbackRate = originalPlaybackRate;

            // Restore user's original sound
            video.muted = originalMuted;

            // Ensure main content plays smoothly immediately
            if (video.paused) {
                video.play().catch(() => {});
            }

            // Record statistical achievement
            recordStat('video', 1, adDuration);
        }
    }

    /**
     * Keep playback speed and mute locked during ads,
     * preventing YouTube scripts from resetting them.
     */
    function attachVideoListeners(video) {
        if (!video || video.__adshield_attached) return;
        video.__adshield_attached = true;

        video.addEventListener('ratechange', () => {
            if (settings.enabled && isAdActive && video.playbackRate !== settings.adSpeed) {
                video.playbackRate = settings.adSpeed;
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
            ytd-popup-container:has(ytd-enforcement-message-view-model)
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
            'ytd-statement-banner-renderer'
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
     * Initialize observation and loops
     */
    function init() {
        // High-frequency watchdog interval (30ms) for instant ad skipping
        if (watchdogTimer) clearInterval(watchdogTimer);
        watchdogTimer = setInterval(() => {
            handleVideoAds();
            neutralizeAntiAdblock();
            cleanBannerAds();
        }, 30);

        // MutationObserver on the body for rapid DOM changes
        if (playerObserver) playerObserver.disconnect();
        playerObserver = new MutationObserver(() => {
            handleVideoAds();
            neutralizeAntiAdblock();
            cleanBannerAds();
        });

        playerObserver.observe(document.body || document.documentElement, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class', 'src']
        });

        // SPA Navigation listeners
        window.addEventListener('yt-navigate-finish', () => {
            handleVideoAds();
            cleanBannerAds();
        });

        window.addEventListener('popstate', () => {
            handleVideoAds();
        });

        // Run immediately
        handleVideoAds();
        cleanBannerAds();
    }

})();
