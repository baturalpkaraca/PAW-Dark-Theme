(() => {
  'use strict';

  const DEFAULT_SETTINGS = {
    enabled: true,
    palette: 'carbon',
    mode: 'smart',
    brightness: 100,
    contrast: 100,
    warmth: 0
  };

  function getStorageArea() {
    if (typeof chrome === 'undefined' || !chrome.storage) return null;
    return chrome.storage.sync || chrome.storage.local;
  }

  function readSettings(callback) {
    const primary = getStorageArea();
    if (!primary) {
      callback({ ...DEFAULT_SETTINGS });
      return;
    }

    primary.get(DEFAULT_SETTINGS, (items) => {
      if (chrome.runtime && chrome.runtime.lastError && chrome.storage.local && primary !== chrome.storage.local) {
        chrome.storage.local.get(DEFAULT_SETTINGS, (localItems) => {
          callback({ ...DEFAULT_SETTINGS, ...(localItems || {}) });
        });
        return;
      }
      callback({ ...DEFAULT_SETTINGS, ...(items || {}) });
    });
  }

  function writeSettings(settings, callback) {
    const primary = getStorageArea();
    if (!primary) {
      if (callback) callback();
      return;
    }

    primary.set(settings, () => {
      if (chrome.runtime && chrome.runtime.lastError && chrome.storage.local && primary !== chrome.storage.local) {
        chrome.storage.local.set(settings, () => {
          if (callback) callback();
        });
        return;
      }
      if (callback) callback();
    });
  }

  function updateActionBadge(enabled) {
    if (typeof chrome === 'undefined' || !chrome.action || typeof chrome.action.setBadgeText !== 'function') {
      return;
    }
    const isEnabled = Boolean(enabled);
    chrome.action.setBadgeText({ text: isEnabled ? '' : 'OFF' });
    if (!isEnabled) {
      if (typeof chrome.action.setBadgeBackgroundColor === 'function') {
        chrome.action.setBadgeBackgroundColor({ color: '#525252' });
      }
      if (typeof chrome.action.setBadgeTextColor === 'function') {
        chrome.action.setBadgeTextColor({ color: '#f4f4f4' });
      }
    }
  }

  function syncBadgeFromStorage() {
    readSettings((settings) => {
      updateActionBadge(settings.enabled);
    });
  }

  if (typeof chrome !== 'undefined' && chrome.runtime) {
    if (chrome.runtime.onInstalled) {
      chrome.runtime.onInstalled.addListener(syncBadgeFromStorage);
    }
    if (chrome.runtime.onStartup) {
      chrome.runtime.onStartup.addListener(syncBadgeFromStorage);
    }
  }

  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes) => {
      if (changes && Object.prototype.hasOwnProperty.call(changes, 'enabled')) {
        updateActionBadge(Boolean(changes.enabled.newValue));
      }
    });
  }

  if (typeof chrome !== 'undefined' && chrome.commands && chrome.commands.onCommand) {
    chrome.commands.onCommand.addListener((command) => {
      if (command !== 'toggle-dark-mode') return;

      readSettings((current) => {
        const next = {
          ...DEFAULT_SETTINGS,
          ...current,
          enabled: !current.enabled,
          palette: 'carbon',
          mode: 'smart'
        };
        writeSettings(next, () => {
          updateActionBadge(next.enabled);
        });
      });
    });
  }

  syncBadgeFromStorage();
})();
