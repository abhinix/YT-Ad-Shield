/**
 * YouTube Ad Shield - Player Bridge (MAIN World)
 * Runs directly in YouTube's page context to invoke internal player APIs (e.g. skipAd)
 * for instant, zero-delay ad skipping.
 */

(function () {
    'use strict';

    /**
     * Attempt to trigger YouTube's internal player skipAd method
     */
    function tryInternalPlayerSkip() {
        const player = document.getElementById('movie_player') || document.querySelector('.html5-video-player');
        if (!player) return false;

        let skipped = false;

        // 1. Direct player skipAd() method
        if (typeof player.skipAd === 'function') {
            try {
                player.skipAd();
                skipped = true;
            } catch (e) {}
        }

        // 2. Next ad / cancel playback methods if ad is interrupting
        if (!skipped && player.classList.contains('ad-showing')) {
            const video = player.querySelector('video');
            if (video) {
                try {
                    video.muted = true;
                    video.playbackRate = 16.0;
                    if (isFinite(video.duration) && video.duration > 0) {
                        video.currentTime = video.duration;
                    }
                    video.dispatchEvent(new Event('ended', { bubbles: true }));
                    if (video.paused) {
                        video.play().catch(() => {});
                    }
                } catch (e) {}
            }
        }

        return skipped;
    }

    // High frequency check in MAIN world
    setInterval(() => {
        const player = document.getElementById('movie_player') || document.querySelector('.html5-video-player');
        if (player && (player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting'))) {
            tryInternalPlayerSkip();
        }
    }, 50);

    // Listen for custom trigger from content script
    window.addEventListener('yt-adshield-skip', () => {
        tryInternalPlayerSkip();
    });

})();
