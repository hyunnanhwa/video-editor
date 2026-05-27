/**
 * Leon Video Editor — Preview rendering
 *
 * 현재 playhead 시점의 프레임을 미리보기 캔버스 영역에 그립니다.
 * 일반 클립일 때는 단일 <img>/<video>를, 트랜지션 구간일 때는
 * from/to 두 미디어를 겹쳐서 transitions.js의 applyTransitionDOM을 사용합니다.
 */
(function () {
  'use strict';
  const Leon = window.Leon;
  const { state, utils } = Leon;

  let previewCanvas;
  let previewStage;
  let resSelect;
  let resDimEl;
  let currentMediaEl = null;
  let currentMediaKey = null;

  Leon.initPreview = function () {
    previewCanvas = document.getElementById('preview-canvas');
    previewStage = document.querySelector('.preview-stage');
    resSelect = document.getElementById('res-select');
    resDimEl = document.getElementById('res-dim');

    // 해상도 옵션 채우기
    if (resSelect) {
      Leon.RESOLUTIONS.forEach(r => {
        const opt = document.createElement('option');
        opt.value = r.id;
        opt.textContent = r.label;
        resSelect.appendChild(opt);
      });
      resSelect.value = state.resolutionId;
      resSelect.addEventListener('change', (e) => {
        state.resolutionId = e.target.value;
        Leon.applyResolution();
        Leon.renderPreview();
        utils.setStatus(`Resolution changed to ${Leon.getResolution().label}`);
      });
    }

    Leon.applyResolution();
  };

  /**
   * 현재 state.resolutionId 에 따라 미리보기/익스포트 캔버스 비율을 동기화.
   */
  Leon.applyResolution = function () {
    const r = Leon.getResolution();

    // 미리보기 캔버스 비율
    if (previewCanvas) {
      previewCanvas.style.setProperty('--preview-aspect', r.aspect);
    }
    // 비율 카테고리 데이터 속성 (CSS 분기용)
    if (previewStage) {
      const ratio = r.width / r.height;
      let cat = 'wide';
      if (ratio < 0.95) cat = 'tall';
      else if (ratio < 1.2) cat = 'square';
      previewStage.dataset.aspect = cat;
    }
    // 익스포트 캔버스 실제 픽셀 크기 + 비율
    const exportCanvas = document.getElementById('export-canvas');
    if (exportCanvas) {
      exportCanvas.width = r.width;
      exportCanvas.height = r.height;
      exportCanvas.style.setProperty('--export-aspect', r.aspect);
    }
    // 상단바 차원 표시
    if (resDimEl) {
      resDimEl.textContent = `${r.width} × ${r.height}`;
    }
    // 미리보기에 미디어가 이미 떠 있다면 강제 갱신
    currentMediaKey = null;
  };

  // ====== TIME-LOOKUP HELPERS ======
  Leon.getClipAt = function (time) {
    const sorted = [...state.clips].sort((a, b) => a.start - b.start);
    for (const c of sorted) {
      if (time >= c.start && time < c.start + c.duration) return c;
    }
    return null;
  };

  Leon.getTransitionAt = function (time) {
    for (const tr of state.transitions) {
      const clip = state.clips.find(c => c.id === tr.afterClipId);
      if (!clip) continue;
      const boundary = clip.start + clip.duration;
      const trStart = boundary - tr.duration / 2;
      const trEnd = boundary + tr.duration / 2;
      if (time >= trStart && time < trEnd) {
        const progress = (time - trStart) / tr.duration;
        const sorted = [...state.clips].sort((a, b) => a.start - b.start);
        const idx = sorted.findIndex(c => c.id === clip.id);
        const nextClip = sorted[idx + 1];
        return { tr, fromClip: clip, toClip: nextClip, progress };
      }
    }
    return null;
  };

  // ====== EMPTY STATES ======
  function showPreviewEmpty() {
    currentMediaEl = null;
    currentMediaKey = null;
    previewCanvas.innerHTML = `
      <div class="br"></div>
      <div class="preview-empty">
        <div class="preview-empty-large">LEON</div>
        <div>DROP ASSETS · BUILD TIMELINE · CREATE</div>
      </div>
    `;
  }

  function showPreviewEmptyFrame() {
    currentMediaEl = null;
    currentMediaKey = null;
    previewCanvas.innerHTML = `
      <div class="br"></div>
      <div class="preview-empty">
        <div style="font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:1px;">— EMPTY FRAME —</div>
      </div>
    `;
  }

  // ====== MAIN ======
  Leon.renderPreview = function () {
    if (!state.clips.length) {
      showPreviewEmpty();
      document.getElementById('cur-time').textContent = '00:00.00';
      document.getElementById('preview-status').textContent = '— READY —';
      return;
    }

    const t = state.playhead;
    const trans = Leon.getTransitionAt(t);
    const clip = Leon.getClipAt(t);

    if (!clip && !trans) {
      showPreviewEmptyFrame();
      document.getElementById('cur-time').textContent = utils.formatTime(t);
      return;
    }

    if (trans && trans.fromClip && trans.toClip) {
      const fromAsset = state.assets.find(a => a.id === trans.fromClip.assetId);
      const toAsset = state.assets.find(a => a.id === trans.toClip.assetId);
      if (fromAsset && toAsset) {
        renderTransitionFrame(fromAsset, toAsset, trans.tr.type, trans.progress);
        document.getElementById('cur-time').textContent = utils.formatTime(t);
        document.getElementById('preview-status').textContent = '— ' + trans.tr.type.toUpperCase() + ' —';
        return;
      }
    }

    if (clip) {
      const asset = state.assets.find(a => a.id === clip.assetId);
      if (!asset) {
        showPreviewEmptyFrame();
        return;
      }
      const localTime = t - clip.start + (clip.trimStart || 0);
      renderClipFrame(asset, localTime);
      document.getElementById('cur-time').textContent = utils.formatTime(t);
      document.getElementById('preview-status').textContent = state.playing ? '— PLAYING —' : '— PAUSED —';
    }
  };

  function renderClipFrame(asset, localTime) {
    const key = asset.id + '-solo';
    const stillAttached = currentMediaEl && previewCanvas.contains(currentMediaEl);
    if (currentMediaKey !== key || !stillAttached) {
      previewCanvas.innerHTML = '<div class="br"></div>';
      if (asset.type === 'image') {
        const img = document.createElement('img');
        img.onerror = () => {
          console.warn('Image failed to load:', asset.name);
          utils.setStatus(`⚠ Failed to load image: ${asset.name}`);
        };
        img.alt = asset.name;
        img.src = asset.url;
        previewCanvas.appendChild(img);
        currentMediaEl = img;
      } else {
        const v = document.createElement('video');
        v.src = asset.url;
        v.muted = true;
        v.playsInline = true;
        v.onerror = () => {
          console.warn('Video failed to load:', asset.name);
          utils.setStatus(`⚠ Failed to load video: ${asset.name}`);
        };
        previewCanvas.appendChild(v);
        currentMediaEl = v;
      }
      currentMediaKey = key;
    }
    if (asset.type === 'video' && currentMediaEl) {
      const target = Math.min(localTime, asset.duration - 0.05);
      if (Math.abs(currentMediaEl.currentTime - target) > 0.1) {
        try { currentMediaEl.currentTime = Math.max(0, target); } catch (e) { /* ignore */ }
      }
      if (state.playing && currentMediaEl.paused) {
        currentMediaEl.play().catch(() => { });
      } else if (!state.playing && !currentMediaEl.paused) {
        currentMediaEl.pause();
      }
    }
    if (currentMediaEl) {
      currentMediaEl.style.opacity = '1';
      currentMediaEl.style.transform = '';
      currentMediaEl.style.filter = '';
      currentMediaEl.style.clipPath = '';
    }
  }

  function renderTransitionFrame(fromAsset, toAsset, type, progress) {
    const key = fromAsset.id + '-' + toAsset.id + '-trans';
    const stillAttached = previewCanvas.querySelector('[data-role="from"]') &&
                          previewCanvas.querySelector('[data-role="to"]');
    if (currentMediaKey !== key || !stillAttached) {
      previewCanvas.innerHTML = '<div class="br"></div>';
      const fromEl = makeMediaEl(fromAsset);
      fromEl.dataset.role = 'from';
      fromEl.style.zIndex = '1';
      previewCanvas.appendChild(fromEl);

      const toEl = makeMediaEl(toAsset);
      toEl.dataset.role = 'to';
      toEl.style.zIndex = '2';
      previewCanvas.appendChild(toEl);

      currentMediaKey = key;
      currentMediaEl = null;
    }
    const fromEl = previewCanvas.querySelector('[data-role="from"]');
    const toEl = previewCanvas.querySelector('[data-role="to"]');
    if (fromEl && toEl) {
      Leon.applyTransitionDOM(fromEl, toEl, type, progress);
    }
  }

  function makeMediaEl(asset) {
    const el = asset.type === 'image' ? document.createElement('img') : document.createElement('video');
    el.src = asset.url;
    if (asset.type === 'video') {
      el.muted = true;
      el.playsInline = true;
    }
    return el;
  }
})();
