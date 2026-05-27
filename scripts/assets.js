/**
 * Leon Video Editor — Asset Library
 * 파일 업로드, 썸네일 생성, 라이브러리 그리드 렌더링, 에셋 삭제.
 */
(function () {
  'use strict';
  const Leon = window.Leon;
  const { state, utils, CONFIG } = Leon;

  // ====== FILE INPUT BINDING ======
  Leon.initAssetLibrary = function () {
    const uploadZone = document.getElementById('upload-zone');
    const fileInput = document.getElementById('file-input');

    uploadZone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => handleFiles(e.target.files));

    ['dragenter', 'dragover'].forEach(evt => {
      uploadZone.addEventListener(evt, (e) => {
        e.preventDefault();
        uploadZone.classList.add('dragover');
      });
    });
    ['dragleave', 'drop'].forEach(evt => {
      uploadZone.addEventListener(evt, (e) => {
        e.preventDefault();
        uploadZone.classList.remove('dragover');
      });
    });
    uploadZone.addEventListener('drop', (e) => {
      e.preventDefault();
      handleFiles(e.dataTransfer.files);
    });
  };

  async function handleFiles(files) {
    let loadedCount = 0;
    let failedCount = 0;
    for (const file of files) {
      const isImage = file.type.startsWith('image/');
      const isVideo = file.type.startsWith('video/');
      if (!isImage && !isVideo) {
        failedCount++;
        continue;
      }

      const url = URL.createObjectURL(file);
      let duration = CONFIG.DEFAULT_IMG_DUR;
      let thumb = url;
      let ok = true;

      try {
        if (isVideo) {
          duration = await getVideoDuration(url);
          thumb = await getVideoThumb(url);
        } else {
          const result = await loadImageSafe(url);
          if (!result) {
            ok = false;
          } else {
            thumb = result.thumb;
          }
        }
      } catch (err) {
        console.error('Failed to load asset:', file.name, err);
        ok = false;
      }

      if (!ok) {
        URL.revokeObjectURL(url);
        failedCount++;
        continue;
      }

      state.assets.push({
        id: utils.uid('a'),
        name: file.name,
        type: isImage ? 'image' : 'video',
        url,
        duration,
        thumb,
      });
      loadedCount++;
    }
    renderAssets();
    if (failedCount > 0) {
      utils.setStatus(`Loaded ${loadedCount} file(s), ${failedCount} failed`);
    } else if (loadedCount > 0) {
      utils.setStatus(`Loaded ${loadedCount} file(s)`);
    }
  }

  function loadImageSafe(url) {
    return new Promise(resolve => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const c = document.createElement('canvas');
          const maxSide = 400;
          const ratio = img.width / img.height;
          if (ratio > 1) {
            c.width = maxSide;
            c.height = Math.round(maxSide / ratio);
          } else {
            c.height = maxSide;
            c.width = Math.round(maxSide * ratio);
          }
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, c.width, c.height);
          resolve({ thumb: c.toDataURL('image/jpeg', 0.75) });
        } catch (e) {
          resolve({ thumb: url });
        }
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  function getVideoDuration(url) {
    return new Promise(resolve => {
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.src = url;
      v.onloadedmetadata = () => resolve(v.duration || CONFIG.DEFAULT_IMG_DUR);
      v.onerror = () => resolve(CONFIG.DEFAULT_IMG_DUR);
    });
  }

  function getVideoThumb(url) {
    return new Promise(resolve => {
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.muted = true;
      v.src = url;
      v.onloadeddata = () => {
        v.currentTime = Math.min(0.1, (v.duration || 1) / 2);
      };
      v.onseeked = () => {
        const c = document.createElement('canvas');
        c.width = 320; c.height = 180;
        const ctx = c.getContext('2d');
        try {
          ctx.drawImage(v, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', 0.6));
        } catch (e) { resolve(url); }
      };
      v.onerror = () => resolve(url);
    });
  }

  // ====== RENDER ======
  function renderAssets() {
    const grid = document.getElementById('asset-grid');
    document.getElementById('asset-count').textContent = state.assets.length;
    if (!state.assets.length) {
      grid.innerHTML = '<div class="asset-empty">No assets yet</div>';
      return;
    }
    grid.innerHTML = '';
    state.assets.forEach(a => {
      const el = document.createElement('div');
      el.className = 'asset';
      el.draggable = true;
      el.dataset.assetId = a.id;
      el.innerHTML = `
        <img src="${a.thumb}" alt="${escapeHtml(a.name)}">
        <div class="asset-type">${a.type.toUpperCase()}</div>
        <div class="asset-name">${escapeHtml(a.name)}</div>
        <button class="asset-delete" title="Remove from library">×</button>
      `;
      el.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('application/x-asset', a.id);
        e.dataTransfer.effectAllowed = 'copy';
      });
      el.querySelector('.asset-delete').addEventListener('click', (e) => {
        e.stopPropagation();
        removeAsset(a.id);
      });
      grid.appendChild(el);
    });
  }

  function removeAsset(assetId) {
    const asset = state.assets.find(a => a.id === assetId);
    if (!asset) return;

    const affectedClips = state.clips.filter(c => c.assetId === assetId);
    if (affectedClips.length > 0) {
      const ok = confirm(
        `"${asset.name}" 은 타임라인에서 ${affectedClips.length}개 클립에 사용 중입니다.\n` +
        `에셋과 관련 클립을 모두 삭제할까요?`
      );
      if (!ok) return;
      const removedIds = new Set(affectedClips.map(c => c.id));
      state.clips = state.clips.filter(c => !removedIds.has(c.id));
      state.transitions = state.transitions.filter(t => !removedIds.has(t.afterClipId));
    }

    if (asset.url && asset.url.startsWith('blob:')) {
      try { URL.revokeObjectURL(asset.url); } catch (e) { /* ignore */ }
    }

    state.assets = state.assets.filter(a => a.id !== assetId);
    renderAssets();
    Leon.renderTimeline();
    utils.setStatus(`Removed "${asset.name}" from library`);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  Leon.renderAssets = renderAssets;
})();
