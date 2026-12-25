/* Runs only in the native wrapper. The public site needs no native bridge code. */
(function () {
  'use strict';
  const sliderSelector = 'input[type="range"][data-project-built],input[type="range"][data-project-logistics-built],input[type="range"][data-fcc-slider]';
  function install(page, view, send) {
    const values = new WeakMap();
    let lastGesture = -Infinity;
    const fromConstruction = event => event.isTrusted && event.target?.closest?.('#factory');

    function rememberGesture(event) {
      if (!fromConstruction(event)) return;
      lastGesture = page.performance.now();
      if ((event.type === 'pointerdown' || event.type === 'keydown') && event.target.matches?.(sliderSelector)) {
        values.set(event.target, Number(event.target.value));
      }
    }

    function emit(kind) {
      if (!view.hidden && !page.NauvisCloudApplying) send(kind);
    }

    for (const type of ['pointerdown', 'pointerup', 'click', 'keydown', 'change']) {
      view.addEventListener(type, rememberGesture, true);
    }
    view.addEventListener('input', event => {
      const slider = event.target;
      if (!fromConstruction(event) || !slider.matches?.(sliderSelector)) return;
      const previous = values.get(slider) ?? Number(slider.dataset.soundValue || slider.defaultValue);
      const current = Number(slider.value);
      if (!Number.isInteger(current)) return;
      values.set(slider, current);
      if (Number.isInteger(previous) && current !== previous) emit('selection');
    }, true);

    function hookCompletion() {
      const sensory = page.NauvisSensory;
      if (typeof sensory?.semantic !== 'function') return;
      const semantic = sensory.semantic;
      sensory.semantic = function (event, ...args) {
        const result = semantic.call(this, event, ...args);
        if (view.body.dataset.workspace === 'factory' && page.performance.now() - lastGesture < 1000) {
          if (event === 'phase') emit('groupComplete');
          if (event === 'complete') emit('projectComplete');
        }
        return result;
      };

      // The PWA's Vibration API control is intentionally disabled on iPhone.
      // Point wrapper users to the native preference instead.
      const note = view.getElementById('sensoryHapticNote');
      if (note) {
        const text = 'Construction haptics are controlled in iPhone Settings → Command Center.';
        const updateNote = () => { if (note.textContent !== text) note.textContent = text; };
        updateNote();
        new page.MutationObserver(updateNote).observe(note, { childList: true, subtree: true, characterData: true });
      }
    }

    if (page.NauvisSensory) hookCompletion();
    else if (view.readyState !== 'complete') view.addEventListener('DOMContentLoaded', hookCompletion, { once: true });
  }

  if (typeof module === 'object' && module.exports) module.exports = { install };
  if (typeof window === 'undefined' || window.top !== window) return;
  const url = new URL(window.location.href);
  const bridge = window.webkit?.messageHandlers?.constructionHaptics;
  if (url.origin !== 'https://jonnyzavala.github.io'
    || !['/nauvis-command-center/', '/nauvis-command-center/index.html'].includes(url.pathname)
    || !bridge) return;
  install(window, document, kind => bridge.postMessage(kind));
})();
