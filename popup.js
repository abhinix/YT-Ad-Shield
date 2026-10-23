/**
 * YouTube Ad Shield - Popup Logic
 * Handles interactive controls, real-time stats, and setting persistence.
 */

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const statusPill = document.getElementById('status-pill');
    const statusText = document.getElementById('status-text');

    const toggleEnabled = document.getElementById('toggle-enabled');
    const toggleSkipVideos = document.getElementById('toggle-skip-videos');
    const toggleMute = document.getElementById('toggle-mute');
    const toggleBanners = document.getElementById('toggle-banners');
    const toggleAntiAdblock = document.getElementById('toggle-anti-adblock');

    const statVideos = document.getElementById('stat-videos');
    const statBanners = document.getElementById('stat-banners');
    const statTime = document.getElementById('stat-time');
    const btnResetStats = document.getElementById('btn-reset-stats');

    // Default settings
    let currentSettings = {
        enabled: true,
        skipVideoAds: true,
        muteVideoAds: true,
        blockBanners: true,
        bypassAntiAdblock: true,
        adSpeed: 16.0
    };

    /**
     * Format time saved from seconds to friendly display
     */
    function formatTimeSaved(seconds) {
        if (!seconds || seconds <= 0) return '0m';
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) {
            return `${minutes}m`;
        }
        const hours = Math.floor(minutes / 60);
        const remainingMins = minutes % 60;
        return remainingMins > 0 ? `${hours}h ${remainingMins}m` : `${hours}h`;
    }

    /**
     * Format numbers with commas
     */
    function formatNumber(num) {
        return (num || 0).toLocaleString();
    }

    /**
     * Update UI based on current settings & stats
     */
    function updateUI(settings, stats) {
        if (settings) {
            currentSettings = { ...currentSettings, ...settings };
            toggleEnabled.checked = currentSettings.enabled;
            toggleSkipVideos.checked = currentSettings.skipVideoAds;
            toggleMute.checked = currentSettings.muteVideoAds;
            toggleBanners.checked = currentSettings.blockBanners;
            toggleAntiAdblock.checked = currentSettings.bypassAntiAdblock;

            // Status Pill
            if (currentSettings.enabled) {
                statusPill.className = 'status-pill active';
                statusText.textContent = 'SHIELD ON';
            } else {
                statusPill.className = 'status-pill inactive';
                statusText.textContent = 'SHIELD OFF';
            }
        }

        if (stats) {
            statVideos.textContent = formatNumber(stats.videoAdsSkipped);
            statBanners.textContent = formatNumber(stats.bannersBlocked);
            statTime.textContent = formatTimeSaved(stats.timeSavedSec);
        }
    }

    /**
     * Save settings to chrome.storage.local
     */
    function saveSettings() {
        currentSettings.enabled = toggleEnabled.checked;
        currentSettings.skipVideoAds = toggleSkipVideos.checked;
        currentSettings.muteVideoAds = toggleMute.checked;
        currentSettings.blockBanners = toggleBanners.checked;
        currentSettings.bypassAntiAdblock = toggleAntiAdblock.checked;

        chrome.storage.local.set({ settings: currentSettings });
        updateUI(currentSettings, null);
    }

    // Load initial data
    chrome.storage.local.get(['settings', 'stats'], (result) => {
        const settings = result.settings || currentSettings;
        const stats = result.stats || { videoAdsSkipped: 0, bannersBlocked: 0, timeSavedSec: 0 };
        updateUI(settings, stats);
    });

    // Listen for live updates (e.g., ads being skipped in the tab right now)
    chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName === 'local') {
            if (changes.settings) {
                updateUI(changes.settings.newValue, null);
            }
            if (changes.stats) {
                updateUI(null, changes.stats.newValue);
            }
        }
    });

    // Event Listeners for Toggles
    toggleEnabled.addEventListener('change', saveSettings);
    toggleSkipVideos.addEventListener('change', saveSettings);
    toggleMute.addEventListener('change', saveSettings);
    toggleBanners.addEventListener('change', saveSettings);
    toggleAntiAdblock.addEventListener('change', saveSettings);

    // Reset Statistics Handler
    btnResetStats.addEventListener('click', () => {
        if (confirm('Reset your ad blocking statistics?')) {
            const freshStats = { videoAdsSkipped: 0, bannersBlocked: 0, timeSavedSec: 0 };
            chrome.storage.local.set({ stats: freshStats }, () => {
                updateUI(null, freshStats);
            });
        }
    });
});
