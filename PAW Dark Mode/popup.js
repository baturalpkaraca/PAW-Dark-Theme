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

  const BUILTIN_HOST_RE = /(?:^|\.)(?:planning-analytics\.cloud\.ibm\.com|planninganalytics\.cloud\.ibm\.com|planninganalytics\.saas\.ibm\.com|planning-analytics\.saas\.ibm\.com|saas\.ibm\.com)$/i;

  let currentSettings = { ...DEFAULT_SETTINGS };
  let feedbackTimer = null;

  const enabledToggle = document.getElementById('enabledToggle');
  const statusBadge = document.getElementById('statusBadge');
  const controlsArea = document.getElementById('controlsArea');
  const brightnessRange = document.getElementById('brightnessRange');
  const contrastRange = document.getElementById('contrastRange');
  const warmthRange = document.getElementById('warmthRange');
  const brightnessVal = document.getElementById('brightnessVal');
  const contrastVal = document.getElementById('contrastVal');
  const warmthVal = document.getElementById('warmthVal');
  const resetBtn = document.getElementById('resetBtn');
  const injectBtn = document.getElementById('injectBtn');
  const feedbackMsg = document.getElementById('feedbackMsg');
  const siteDot = document.getElementById('siteDot');
  const siteHost = document.getElementById('siteHost');
  const siteBadge = document.getElementById('siteBadge');
  const removeSiteBtn = document.getElementById('removeSiteBtn');

  function getCustomScriptIds(hostname) {
    const safeHost = String(hostname || 'site').replace(/[^a-z0-9]/gi, '-').toLowerCase();
    const scriptId = `paw-dark-custom-${safeHost}`;
    return { scriptId, canvasScriptId: `${scriptId}-canvas` };
  }

  function updateSliderTrack(rangeEl) {
    if (!rangeEl || !rangeEl.style) return;
    const min = Number(rangeEl.min || 0);
    const max = Number(rangeEl.max || 100);
    const val = Number(rangeEl.value || min);
    const pct = max > min ? Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100)) : 0;
    rangeEl.style.setProperty('--slider-pct', `${pct.toFixed(1)}%`);
  }

  function showFeedback(text, isError = false) {
    feedbackMsg.textContent = text;
    feedbackMsg.classList.toggle('error', isError);
    if (feedbackTimer) {
      clearTimeout(feedbackTimer);
    }
    feedbackTimer = setTimeout(() => {
      feedbackMsg.textContent = '';
      feedbackMsg.classList.remove('error');
    }, 3000);
  }

  function renderUI(settings) {
    currentSettings = { ...DEFAULT_SETTINGS, ...settings, mode: 'smart', palette: 'carbon' };

    enabledToggle.checked = Boolean(currentSettings.enabled);
    statusBadge.textContent = currentSettings.enabled ? 'Active' : 'Inactive';
    statusBadge.classList.toggle('active', Boolean(currentSettings.enabled));
    controlsArea.classList.toggle('disabled', !currentSettings.enabled);

    brightnessRange.value = currentSettings.brightness;
    contrastRange.value = currentSettings.contrast;
    warmthRange.value = currentSettings.warmth;

    updateSliderTrack(brightnessRange);
    updateSliderTrack(contrastRange);
    updateSliderTrack(warmthRange);

    brightnessVal.textContent = `${currentSettings.brightness}%`;
    contrastVal.textContent = `${currentSettings.contrast}%`;
    warmthVal.textContent = `${currentSettings.warmth}%`;
  }

  function saveAndBroadcast(partialUpdate) {
    currentSettings = { ...currentSettings, ...partialUpdate, mode: 'smart', palette: 'carbon' };
    renderUI(currentSettings);

    const storageArea = chrome.storage.sync || chrome.storage.local;
    storageArea.set(currentSettings, () => {
      if (chrome.runtime && chrome.runtime.lastError && chrome.storage.local) {
        chrome.storage.local.set(currentSettings);
      }
    });

    sendSettingsToActiveTab(currentSettings);
    if (Object.prototype.hasOwnProperty.call(partialUpdate, 'enabled')) {
      refreshTabStatus();
    }
  }

  function sendSettingsToActiveTab(settings) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs && tabs[0];
      if (!tab || typeof tab.id !== 'number') return;

      chrome.tabs.sendMessage(
        tab.id,
        { type: 'PAW_UPDATE_SETTINGS', settings },
        () => {
          // Ignore silently when the active tab has no content script injected
          void chrome.runtime.lastError;
        }
      );
    });
  }

  function pingTabStatus(tabId) {
    return new Promise((resolve) => {
      chrome.tabs.sendMessage(tabId, { type: 'PAW_GET_STATUS' }, (resp) => {
        if (chrome.runtime && chrome.runtime.lastError) {
          resolve(null);
          return;
        }
        resolve(resp && resp.ok ? resp : null);
      });
    });
  }

  function setSiteCardState({ dotClass, hostText, hostTitle, badgeText, showRemove, canApply }) {
    if (siteDot) {
      siteDot.className = `site-dot ${dotClass}`;
    }
    if (siteHost) {
      siteHost.textContent = hostText;
      siteHost.title = hostTitle || hostText;
    }
    if (siteBadge) {
      siteBadge.textContent = badgeText;
    }
    if (removeSiteBtn) {
      removeSiteBtn.hidden = !showRemove;
    }
    if (injectBtn) {
      injectBtn.disabled = !canApply;
    }
  }

  async function refreshTabStatus() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const tab = tabs && tabs[0];
      const url = (tab && tab.url) || '';

      if (!tab || typeof tab.id !== 'number' || !/^https?:/i.test(url)) {
        setSiteCardState({
          dotClass: 'muted',
          hostText: 'Internal browser page',
          hostTitle: url || 'Unavailable',
          badgeText: 'Unavailable',
          showRemove: false,
          canApply: false
        });
        return;
      }

      const parsedUrl = new URL(url);
      const hostname = parsedUrl.hostname;
      const isBuiltin = BUILTIN_HOST_RE.test(hostname);

      let isCustomRegistered = false;
      if (!isBuiltin && chrome.scripting && chrome.scripting.getRegisteredContentScripts) {
        try {
          const { scriptId, canvasScriptId } = getCustomScriptIds(hostname);
          const registered = await chrome.scripting.getRegisteredContentScripts({
            ids: [scriptId, canvasScriptId]
          });
          isCustomRegistered = Array.isArray(registered) && registered.length > 0;
        } catch (_err) {
          isCustomRegistered = false;
        }
      }

      const tabResp = await pingTabStatus(tab.id);
      const tabEnabled = tabResp ? Boolean(tabResp.settings && tabResp.settings.enabled) : Boolean(currentSettings.enabled);

      if (isBuiltin) {
        setSiteCardState({
          dotClass: currentSettings.enabled ? 'active' : 'pending',
          hostText: hostname,
          hostTitle: parsedUrl.origin,
          badgeText: currentSettings.enabled ? 'Built-in' : 'Paused',
          showRemove: false,
          canApply: true
        });
      } else if (isCustomRegistered) {
        setSiteCardState({
          dotClass: tabEnabled && currentSettings.enabled ? 'active' : 'pending',
          hostText: hostname,
          hostTitle: parsedUrl.origin,
          badgeText: tabEnabled && currentSettings.enabled ? 'Custom Site' : 'Paused',
          showRemove: true,
          canApply: true
        });
      } else if (tabResp && tabEnabled) {
        setSiteCardState({
          dotClass: 'active',
          hostText: hostname,
          hostTitle: parsedUrl.origin,
          badgeText: 'Active (Tab)',
          showRemove: false,
          canApply: true
        });
      } else {
        setSiteCardState({
          dotClass: 'muted',
          hostText: hostname,
          hostTitle: parsedUrl.origin,
          badgeText: 'Not Enabled',
          showRemove: false,
          canApply: true
        });
      }
    } catch (_err) {
      setSiteCardState({
        dotClass: 'muted',
        hostText: 'Unavailable',
        hostTitle: '',
        badgeText: 'Unavailable',
        showRemove: false,
        canApply: false
      });
    }
  }

  async function applyToActiveTab() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const tab = tabs && tabs[0];

      if (!tab || typeof tab.id !== 'number') {
        showFeedback('Active tab not found.', true);
        return;
      }

      const url = tab.url || '';
      if (!url || !/^https?:/i.test(url)) {
        showFeedback('Theme cannot be applied to this browser page.', true);
        return;
      }

      const parsedUrl = new URL(url);
      const isBuiltin = BUILTIN_HOST_RE.test(parsedUrl.hostname);

      // Automatically enable Dark Mode when the user clicks Apply to Current Tab
      if (!currentSettings.enabled) {
        saveAndBroadcast({ enabled: true });
      }

      const tabResp = await pingTabStatus(tab.id);
      const alreadyInjected = Boolean(tabResp);

      if (!alreadyInjected) {
        await chrome.scripting.insertCSS({
          target: { tabId: tab.id, allFrames: true },
          files: ['dark-theme.css']
        });

        await chrome.scripting.executeScript({
          target: { tabId: tab.id, allFrames: true },
          files: ['canvas-theme.js'],
          world: 'MAIN'
        });

        await chrome.scripting.executeScript({
          target: { tabId: tab.id, allFrames: true },
          files: ['content.js']
        });
      }

      if (isBuiltin) {
        sendSettingsToActiveTab(currentSettings);
        await refreshTabStatus();
        showFeedback('Dark theme active on this PAW tab!');
        return;
      }

      // Register dynamic content scripts for custom hostnames so dark mode persists across reloads
      let persisted = false;
      try {
        const originPattern = `${parsedUrl.origin}/*`;
        const { scriptId, canvasScriptId } = getCustomScriptIds(parsedUrl.hostname);

        let hasPerm = true;
        if (chrome.permissions && chrome.permissions.contains) {
          hasPerm = await chrome.permissions.contains({ origins: [originPattern] });
          if (!hasPerm && chrome.permissions.request) {
            hasPerm = await chrome.permissions.request({ origins: [originPattern] });
          }
        }

        if (hasPerm && chrome.scripting.registerContentScripts) {
          const existing = await chrome.scripting.getRegisteredContentScripts({
            ids: [scriptId, canvasScriptId]
          });
          const existingIds = new Set((existing || []).map((s) => s.id));
          const toRegister = [];

          if (!existingIds.has(canvasScriptId)) {
            toRegister.push({
              id: canvasScriptId,
              matches: [originPattern],
              js: ['canvas-theme.js'],
              runAt: 'document_start',
              world: 'MAIN',
              allFrames: true,
              persistAcrossSessions: true
            });
          }

          if (!existingIds.has(scriptId)) {
            toRegister.push({
              id: scriptId,
              matches: [originPattern],
              css: ['dark-theme.css'],
              js: ['content.js'],
              runAt: 'document_start',
              allFrames: true,
              persistAcrossSessions: true
            });
          }

          if (toRegister.length > 0) {
            await chrome.scripting.registerContentScripts(toRegister);
          }
          persisted = true;
        }
      } catch (_persistErr) {
        persisted = false;
      }

      sendSettingsToActiveTab(currentSettings);
      await refreshTabStatus();
      showFeedback(
        persisted
          ? 'Theme applied and saved for this domain!'
          : 'Dark theme applied to the current tab!'
      );
    } catch (err) {
      showFeedback(`Failed to apply theme: ${err && err.message ? err.message : 'Unknown error'}`, true);
    }
  }

  async function removeCustomSite() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const tab = tabs && tabs[0];
      if (!tab || typeof tab.id !== 'number' || !tab.url || !/^https?:/i.test(tab.url)) {
        return;
      }

      const parsedUrl = new URL(tab.url);
      if (BUILTIN_HOST_RE.test(parsedUrl.hostname)) {
        return;
      }

      const { scriptId, canvasScriptId } = getCustomScriptIds(parsedUrl.hostname);
      if (chrome.scripting && chrome.scripting.unregisterContentScripts) {
        try {
          await chrome.scripting.unregisterContentScripts({ ids: [scriptId, canvasScriptId] });
        } catch (_unregErr) {
          // Ignore when script IDs are already unregistered
        }
      }

      // Turn off Dark Mode on this tab only, leaving global settings untouched for IBM PAW tabs
      await new Promise((resolve) => {
        chrome.tabs.sendMessage(
          tab.id,
          { type: 'PAW_UPDATE_SETTINGS', settings: { ...currentSettings, enabled: false } },
          () => {
            void (chrome.runtime && chrome.runtime.lastError);
            resolve();
          }
        );
      });

      await refreshTabStatus();
      showFeedback('Removed custom site from auto-dark list.');
    } catch (err) {
      showFeedback(`Failed to remove site: ${err && err.message ? err.message : 'Unknown error'}`, true);
    }
  }

  // Event Listeners
  enabledToggle.addEventListener('change', () => {
    saveAndBroadcast({ enabled: enabledToggle.checked });
  });

  brightnessRange.addEventListener('input', () => {
    saveAndBroadcast({ brightness: Number(brightnessRange.value) });
  });

  contrastRange.addEventListener('input', () => {
    saveAndBroadcast({ contrast: Number(contrastRange.value) });
  });

  warmthRange.addEventListener('input', () => {
    saveAndBroadcast({ warmth: Number(warmthRange.value) });
  });

  document.querySelectorAll('.range-resettable').forEach((el) => {
    el.addEventListener('dblclick', () => {
      const key = el.getAttribute('data-key');
      const def = Number(el.getAttribute('data-default'));
      if (!key || Number.isNaN(def)) return;
      saveAndBroadcast({ [key]: def });
      showFeedback('Metric reset to default.');
    });
  });

  resetBtn.addEventListener('click', () => {
    saveAndBroadcast({ ...DEFAULT_SETTINGS });
    showFeedback('Settings reset to defaults.');
  });

  injectBtn.addEventListener('click', () => {
    applyToActiveTab();
  });

  if (removeSiteBtn) {
    removeSiteBtn.addEventListener('click', () => {
      removeCustomSite();
    });
  }

  if (chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes) => {
      const updated = { ...currentSettings };
      let changed = false;
      for (const key of Object.keys(DEFAULT_SETTINGS)) {
        if (changes[key]) {
          updated[key] = changes[key].newValue;
          changed = true;
        }
      }
      if (changed) {
        renderUI(updated);
        refreshTabStatus();
      }
    });
  }

  // Load saved settings and active tab status on popup open
  const storageArea = chrome.storage.sync || chrome.storage.local;
  storageArea.get(DEFAULT_SETTINGS, (items) => {
    if (chrome.runtime && chrome.runtime.lastError && chrome.storage.local) {
      chrome.storage.local.get(DEFAULT_SETTINGS, (localItems) => {
        renderUI(localItems || DEFAULT_SETTINGS);
        refreshTabStatus();
      });
      return;
    }
    renderUI(items || DEFAULT_SETTINGS);
    refreshTabStatus();
  });
})();
