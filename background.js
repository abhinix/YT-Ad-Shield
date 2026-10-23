/**
 * YouTube Ad Shield - Service Worker (Background Script)
 * Manages extension initialization, state defaults, and badge updates.
 */

const DEFAULT_SETTINGS = {
    enabled: true,
    skipVideoAds: true,
    muteVideoAds: true,
    blockBanners: true,
    bypassAntiAdblock: true,
    adSpeed: 16.0
};

const DEFAULT_STATS = {
    videoAdsSkipped: 0,
    bannersBlocked: 0,
    timeSavedSec: 0
};

// Initialize extension defaults on install
chrome.runtime.onInstalled.addListener(() => {
    chrome.storage.local.get(['settings', 'stats'], (result) => {
        if (!result.settings) {
            chrome.storage.local.set({ settings: DEFAULT_SETTINGS });
        }
        if (!result.stats) {
            chrome.storage.local.set({ stats: DEFAULT_STATS });
        }
        updateBadge(result.settings || DEFAULT_SETTINGS, result.stats || DEFAULT_STATS);
    });
});

// Update badge display when settings or stats change
chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local') {
        chrome.storage.local.get(['settings', 'stats'], (result) => {
            const currentSettings = result.settings || DEFAULT_SETTINGS;
            const currentStats = result.stats || DEFAULT_STATS;
            updateBadge(currentSettings, currentStats);
        });
    }
});

function updateBadge(settings, stats) {
    if (!settings.enabled) {
        chrome.action.setBadgeText({ text: 'OFF' });
        chrome.action.setBadgeBackgroundColor({ color: '#64748B' });
        return;
    }

    const totalBlocked = (stats.videoAdsSkipped || 0) + (stats.bannersBlocked || 0);
    if (totalBlocked > 0) {
        let badgeStr = totalBlocked > 999 ? `${(totalBlocked / 1000).toFixed(1)}k` : `${totalBlocked}`;
        chrome.action.setBadgeText({ text: badgeStr });
        chrome.action.setBadgeBackgroundColor({ color: '#FF0033' });
    } else {
        chrome.action.setBadgeText({ text: 'ON' });
        chrome.action.setBadgeBackgroundColor({ color: '#22C55E' });
    }
}
