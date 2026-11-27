/**
 * YouTube Ad Shield - Player Bridge (MAIN World)
 * Runs at document_start in YouTube's page context to:
 * 1. Strip ad metadata from player responses before ads can load or show a skip button.
 * 2. Force-skip any fallback in-player ads via internal player APIs.
 * 3. Preserve and restore the user's selected playback speed (e.g. 2x) after ads.
 */

(function () {
    'use strict';

    let bridgeSettings = {
        enabled: true,
        skipVideoAds: true,
        muteVideoAds: true,
        adSpeed: 16.0
    };

    let lastNormalPlaybackRate = 1.0;
    let customUnlockedRate = null;
    let wasAdShowing = false;
    let lastBlockedNotifyAt = 0;

    const playbackRateDesc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'playbackRate');
    let allowRateWrite = false;

    function setRawPlaybackRate(video, rate) {
        if (!video) return;
        allowRateWrite = true;
        try {
            if (playbackRateDesc && playbackRateDesc.set) {
                playbackRateDesc.set.call(video, rate);
            } else {
                video.playbackRate = rate;
            }
        } finally {
            allowRateWrite = false;
        }
    }

    if (playbackRateDesc && playbackRateDesc.configurable && playbackRateDesc.get && playbackRateDesc.set) {
        try {
            Object.defineProperty(HTMLMediaElement.prototype, 'playbackRate', {
                configurable: true,
                enumerable: true,
                get() {
                    return playbackRateDesc.get.call(this);
                },
                set(val) {
                    if (!allowRateWrite && customUnlockedRate && !wasAdShowing) {
                        // Keep 3x locked without re-firing ratechange if already at 3x
                        const current = playbackRateDesc.get.call(this);
                        if (Math.abs(current - customUnlockedRate) >= 0.01) {
                            playbackRateDesc.set.call(this, customUnlockedRate);
                        }
                        return;
                    }
                    playbackRateDesc.set.call(this, val);
                }
            });
        } catch (e) {}
    }

    function isSkippingActive() {
        return Boolean(bridgeSettings.enabled && bridgeSettings.skipVideoAds);
    }

    function notifyAdBlocked() {
        const now = Date.now();
        if (now - lastBlockedNotifyAt < 1500) return;
        lastBlockedNotifyAt = now;
        try {
            window.dispatchEvent(new CustomEvent('yt-adshield-ad-blocked'));
        } catch (e) {}
    }

    /**
     * Remove ad placement fields from YouTube player response payloads
     */
    function stripAdsFromPayload(obj) {
        if (!obj || typeof obj !== 'object') return false;

        let stripped = false;
        const adKeys = ['adPlacements', 'playerAds', 'adSlots', 'adBreakHeartbeatParams'];

        for (const key of adKeys) {
            if (key in obj) {
                delete obj[key];
                stripped = true;
            }
        }

        if (obj.playerResponse && typeof obj.playerResponse === 'object') {
            if (stripAdsFromPayload(obj.playerResponse)) {
                stripped = true;
            }
        }

        return stripped;
    }

    /**
     * Intercept window.ytInitialPlayerResponse assignment at document_start
     */
    function hookInitialPlayerResponse() {
        let currentVal = window.ytInitialPlayerResponse;
        if (currentVal && isSkippingActive()) {
            if (stripAdsFromPayload(currentVal)) {
                notifyAdBlocked();
            }
        }

        try {
            Object.defineProperty(window, 'ytInitialPlayerResponse', {
                configurable: true,
                enumerable: true,
                get() {
                    return currentVal;
                },
                set(val) {
                    if (val && typeof val === 'object' && isSkippingActive()) {
                        if (stripAdsFromPayload(val)) {
                            notifyAdBlocked();
                        }
                    }
                    currentVal = val;
                }
            });
        } catch (e) {}
    }

    /**
     * Check if a URL is an ad/telemetry request that triggers interruption delays if network-blocked
     */
    function isAdRequestUrl(url) {
        if (typeof url !== 'string') return false;
        return (
            url.includes('/pagead/') ||
            url.includes('/api/stats/ads') ||
            url.includes('/get_midroll_info') ||
            url.includes('/youtubei/v1/ad_break')
        );
    }

    /**
     * Intercept JSON.parse, fetch, and Response.prototype.json to strip ad payloads cleanly
     */
    function hookPlayerDataParsers() {
        const origParse = JSON.parse;
        JSON.parse = function () {
            const parsed = origParse.apply(this, arguments);
            if (isSkippingActive() && parsed && typeof parsed === 'object') {
                if (stripAdsFromPayload(parsed)) {
                    notifyAdBlocked();
                }
            }
            return parsed;
        };

        if (typeof window.fetch === 'function') {
            const origFetch = window.fetch;
            window.fetch = function (input, init) {
                if (isSkippingActive()) {
                    const url = typeof input === 'string' ? input : (input && input.url) || '';
                    if (isAdRequestUrl(url)) {
                        return Promise.resolve(new Response('{}', {
                            status: 200,
                            statusText: 'OK',
                            headers: { 'Content-Type': 'application/json' }
                        }));
                    }
                }
                return origFetch.apply(this, arguments);
            };
        }

        if (typeof Response !== 'undefined' && Response.prototype && Response.prototype.json) {
            const origJson = Response.prototype.json;
            Response.prototype.json = function () {
                return origJson.apply(this, arguments).then((data) => {
                    if (isSkippingActive() && data && typeof data === 'object') {
                        if (stripAdsFromPayload(data)) {
                            notifyAdBlocked();
                        }
                    }
                    return data;
                });
            };
        }
    }

    /**
     * Read YouTube's persisted playback rate from sessionStorage if available
     */
    function getStoredYouTubeRate() {
        try {
            const raw = sessionStorage.getItem('yt-player-playback-rate');
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            const rate = parseFloat(parsed && parsed.data);
            return (isFinite(rate) && rate > 0 && rate < 4) ? rate : null;
        } catch (e) {
            return null;
        }
    }

    /**
     * Apply the target playback rate to both YouTube's player API and the video element
     */
    function applyPlaybackRate(targetRate) {
        if (!isFinite(targetRate) || targetRate <= 0 || targetRate >= 4) return;

        const player = document.getElementById('movie_player') || document.querySelector('.html5-video-player');
        const video = (player && player.querySelector('video')) || document.querySelector('video');

        if (player && (player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting'))) {
            return;
        }

        if (player && typeof player.setPlaybackRate === 'function' && targetRate <= 2) {
            try {
                player.setPlaybackRate(targetRate);
            } catch (e) {}
        }

        if (video && Math.abs(video.playbackRate - targetRate) > 0.01) {
            try {
                setRawPlaybackRate(video, targetRate);
            } catch (e) {}
        }
    }

    /**
     * Click any skip button from the MAIN world context
     */
    function clickSkipButtonsMain() {
        const selectors = [
            '.ytp-skip-ad-button',
            '.ytp-ad-skip-button-modern',
            '.ytp-ad-skip-button',
            '.ytp-ad-skip-button-slot button',
            '.ytp-ad-skip-button-container button',
            '.ytp-ad-preview-container button'
        ];

        for (const selector of selectors) {
            const buttons = document.querySelectorAll(selector);
            for (const btn of buttons) {
                if (btn && !btn.disabled && btn.getAttribute('aria-hidden') !== 'true') {
                    try {
                        btn.click();
                        btn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
                    } catch (e) {}
                }
            }
        }
    }

    /**
     * Attempt to skip any ad that still reached the player
     */
    function tryInternalPlayerSkip() {
        if (!isSkippingActive()) return false;

        const player = document.getElementById('movie_player') || document.querySelector('.html5-video-player');
        if (!player) return false;

        const adShowing = player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting');
        if (!adShowing) return false;

        if (typeof player.skipAd === 'function') {
            try {
                player.skipAd();
            } catch (e) {}
        }

        clickSkipButtonsMain();

        const video = player.querySelector('video');
        if (video) {
            try {
                if (bridgeSettings.muteVideoAds) {
                    video.muted = true;
                }
                setRawPlaybackRate(video, bridgeSettings.adSpeed || 16.0);
                if (isFinite(video.duration) && video.duration > 0) {
                    video.currentTime = video.duration;
                    video.dispatchEvent(new Event('ended', { bubbles: true }));
                }
                if (video.paused) {
                    video.play().catch(() => {});
                }
            } catch (e) {}
        }

        return true;
    }

    /**
     * Monitor player state for fallback ad skipping and playback rate preservation
     */
    function monitorPlayer() {
        const player = document.getElementById('movie_player') || document.querySelector('.html5-video-player');
        if (!player) return;

        const adShowing = player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting');

        if (adShowing) {
            wasAdShowing = true;
            if (isSkippingActive()) {
                tryInternalPlayerSkip();
            }
            return;
        }

        if (wasAdShowing) {
            wasAdShowing = false;
            const playerRate = (typeof player.getPlaybackRate === 'function') ? player.getPlaybackRate() : null;
            const storedRate = getStoredYouTubeRate();
            const targetRate = customUnlockedRate
                || ((playerRate && playerRate > 0 && playerRate < 4 && playerRate !== 1.0)
                    ? playerRate
                    : (lastNormalPlaybackRate !== 1.0 ? lastNormalPlaybackRate : (storedRate || lastNormalPlaybackRate)));

            applyPlaybackRate(targetRate);
            setTimeout(() => applyPlaybackRate(targetRate), 100);
            setTimeout(() => applyPlaybackRate(targetRate), 350);
            return;
        }

        // Continuously track legitimate non-ad playback rate or enforce custom 3x rate
        const video = player.querySelector('video');
        if (customUnlockedRate && video && Math.abs(video.playbackRate - customUnlockedRate) > 0.01) {
            applyPlaybackRate(customUnlockedRate);
        } else if (video && video.playbackRate > 0 && video.playbackRate < 4) {
            lastNormalPlaybackRate = video.playbackRate;
        } else if (typeof player.getPlaybackRate === 'function') {
            const pRate = player.getPlaybackRate();
            if (pRate > 0 && pRate < 4) {
                lastNormalPlaybackRate = pRate;
            }
        }
    }

    hookInitialPlayerResponse();
    hookPlayerDataParsers();

    setInterval(monitorPlayer, 50);

    window.addEventListener('yt-adshield-skip', () => {
        tryInternalPlayerSkip();
    });

    window.addEventListener('yt-adshield-settings', (event) => {
        if (event && event.detail && typeof event.detail === 'object') {
            bridgeSettings = { ...bridgeSettings, ...event.detail };
        }
    });

    window.addEventListener('yt-adshield-set-custom-rate', (event) => {
        const rate = event && event.detail && event.detail.rate;
        if (isFinite(rate) && rate > 0 && rate < 4) {
            customUnlockedRate = rate;
            lastNormalPlaybackRate = rate;
            applyPlaybackRate(rate);
        } else {
            customUnlockedRate = null;
        }
    });

    window.addEventListener('yt-adshield-restore-rate', (event) => {
        const requestedRate = event && event.detail && event.detail.rate;
        const player = document.getElementById('movie_player') || document.querySelector('.html5-video-player');
        const playerRate = (player && typeof player.getPlaybackRate === 'function') ? player.getPlaybackRate() : null;
        const storedRate = getStoredYouTubeRate();

        let targetRate = customUnlockedRate || lastNormalPlaybackRate;
        if (!customUnlockedRate) {
            if (requestedRate && requestedRate > 0 && requestedRate < 4 && requestedRate !== 1.0) {
                targetRate = requestedRate;
            } else if (playerRate && playerRate > 0 && playerRate < 4 && playerRate !== 1.0) {
                targetRate = playerRate;
            } else if (storedRate && storedRate !== 1.0) {
                targetRate = storedRate;
            }
        }

        applyPlaybackRate(targetRate);
        setTimeout(() => applyPlaybackRate(targetRate), 100);
        setTimeout(() => applyPlaybackRate(targetRate), 350);
    });
})();
