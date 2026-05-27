/**
 * Leon Video Editor — Timeline
 * 타임라인 트랙, 클립 드래그/리사이즈/삭제, 트랜지션 드롭, ruler 표시.
 */
(function () {
  'use strict';
  const Leon = window.Leon;
  const { state, utils, CONFIG } = Leon;

  let trackContent;
  let transListEl;

  Leon.initTimeline = function () {
    trackContent = document.getElementById('track-content');
    transListEl = document.getElementById('transition-list');

    // 트랜지션 라이브러리 채우기
    Leon.TRANSITIONS.forEach(name => {
      const el = document.createElement('div');
      el.className = 'transition-item';
      el.draggable = true;
      el.dataset.transition = name;
      el.innerHTML = `
        <div class="transition-preview"></div>
        <div class="transition-name">${name}</div>
      `;
      el.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('application/x-transition', name);
        e.dataTransfer.effectAllowed = 'copy';
      });
      transListEl.appendChild(el);
    });
    document.getElementById('trans-count').textContent = Leon.TRANSITIONS.length;

    // 트랙 드롭 존
    trackContent.addEventListener('dragover', (e) => {
      if (e.dataTransfer.types.includes('application/x-asset') ||
          e.dataTransfer.types.includes('application/x-transition')) {
        e.preventDefault();
        trackContent.classList.add('drag-over');
      }
    });
    trackContent.addEventListener('dragleave', () => {
      trackContent.classList.remove('drag-over');
    });
    trackContent.addEventListener('drop', (e) => {
      e.preventDefault();
      trackContent.classList.remove('drag-over');
      const rect = trackContent.getBoundingClientRect();
      const x = e.clientX - rect.left + trackContent.scrollLeft;
      const dropSec = Math.max(0, x / CONFIG.PX_PER_SEC);

      const assetId = e.dataTransfer.getData('application/x-asset');
      const transition = e.dataTransfer.getData('application/x-transition');

      if (assetId) {
        addClipFromAsset(assetId, dropSec);
      } else if (transition) {
        addTransitionAt(transition, dropSec);
      }
    });

    // 트랙 외부 클릭 시 선택 해제 + playhead 이동
    trackContent.addEventListener('mousedown', (e) => {
      if (e.target === trackContent) {
        state.selectedClipId = null;
        Leon.renderTimeline();
      }
    });

    document.getElementById('timeline-tracks').addEventListener('click', (e) => {
      if (e.target.closest('.clip') || e.target.closest('.timeline-transition')) return;
      const rect = trackContent.getBoundingClientRect();
      const x = e.clientX - rect.left;
      if (x < 0) return;
      state.playhead = Math.max(0, x / CONFIG.PX_PER_SEC);
      state.playing = false;
      Leon.updatePlayIcon();
      Leon.renderPreview();
      Leon.updatePlayhead();
    });
  };

  // ====== ADD ======
  function addClipFromAsset(assetId, atSec = null) {
    const asset = state.assets.find(a => a.id === assetId);
    if (!asset) return;

    let start;
    if (atSec === null) {
      start = utils.getTimelineEnd();
    } else {
      const sorted = [...state.clips].sort((a, b) => a.start - b.start);
      start = atSec;
      for (const c of sorted) {
        if (start < c.start + c.duration && start + asset.duration > c.start) {
          start = c.start + c.duration;
        }
      }
    }

    const wasEmpty = state.clips.length === 0;

    state.clips.push({
      id: utils.uid('c'),
      assetId,
      start,
      duration: asset.duration,
      trimStart: 0,
    });

    if (wasEmpty) state.playhead = start;

    Leon.renderTimeline();
    utils.setStatus(`Added clip: ${asset.name}`);
  }

  function addTransitionAt(transitionName, atSec) {
    const sorted = [...state.clips].sort((a, b) => a.start - b.start);
    if (sorted.length < 2) {
      utils.setStatus('Need at least 2 clips to add a transition');
      return;
    }
    let bestPair = null;
    let bestDist = Infinity;
    for (let i = 0; i < sorted.length - 1; i++) {
      const boundary = sorted[i].start + sorted[i].duration;
      const dist = Math.abs(boundary - atSec);
      if (dist < bestDist) {
        bestDist = dist;
        bestPair = sorted[i];
      }
    }
    if (!bestPair) return;

    state.transitions = state.transitions.filter(t => t.afterClipId !== bestPair.id);
    state.transitions.push({
      id: utils.uid('t'),
      afterClipId: bestPair.id,
      type: transitionName,
      duration: CONFIG.TRANSITION_DUR,
    });
    Leon.renderTimeline();
    utils.setStatus(`Inserted "${transitionName}" transition`);
  }

  // ====== RENDER ======
  Leon.renderTimeline = function () {
    if (!trackContent) return;
    trackContent.innerHTML = '';

    const sorted = [...state.clips].sort((a, b) => a.start - b.start);

    sorted.forEach(clip => {
      const asset = state.assets.find(a => a.id === clip.assetId);
      if (!asset) return;
      const el = document.createElement('div');
      el.className = 'clip type-' + asset.type + (state.selectedClipId === clip.id ? ' selected' : '');
      el.style.left = (clip.start * CONFIG.PX_PER_SEC) + 'px';
      el.style.width = (clip.duration * CONFIG.PX_PER_SEC) + 'px';
      el.dataset.clipId = clip.id;
      el.innerHTML = `
        <div class="resize-handle left"></div>
        <div class="clip-thumb" style="background-image:url('${asset.thumb}')"></div>
        <div class="clip-label">
          <span>${escapeHtml(asset.name)}</span>
          <span class="duration">${clip.duration.toFixed(1)}s</span>
        </div>
        <div class="resize-handle right"></div>
        <button class="clip-delete" title="Delete clip">×</button>
      `;
      trackContent.appendChild(el);
      attachClipInteractions(el, clip);
    });

    state.transitions.forEach(tr => {
      const clip = state.clips.find(c => c.id === tr.afterClipId);
      if (!clip) return;
      const boundary = clip.start + clip.duration;
      const el = document.createElement('div');
      el.className = 'timeline-transition';
      el.style.left = ((boundary - tr.duration / 2) * CONFIG.PX_PER_SEC) + 'px';
      el.style.width = (tr.duration * CONFIG.PX_PER_SEC) + 'px';
      el.title = tr.type + ' — double-click to remove';
      el.textContent = tr.type;
      el.addEventListener('dblclick', () => {
        state.transitions = state.transitions.filter(t => t.id !== tr.id);
        Leon.renderTimeline();
        utils.setStatus(`Removed "${tr.type}"`);
      });
      trackContent.appendChild(el);
    });

    renderRuler();
    document.getElementById('total-time').textContent = utils.formatTime(utils.getTimelineEnd());

    const end = utils.getTimelineEnd();
    trackContent.style.minWidth = Math.max(800, end * CONFIG.PX_PER_SEC + 200) + 'px';

    if (state.clips.length && state.playhead > end) {
      state.playhead = Math.max(0, end - 0.01);
    }

    Leon.renderPreview();
    Leon.updatePlayhead();
  };

  function renderRuler() {
    const ruler = document.getElementById('timeline-ruler');
    ruler.innerHTML = '';
    const totalSec = Math.max(30, Math.ceil(utils.getTimelineEnd()) + 10);
    ruler.style.width = (totalSec * CONFIG.PX_PER_SEC + 60) + 'px';
    for (let s = 0; s <= totalSec; s++) {
      const mark = document.createElement('div');
      mark.className = 'ruler-mark' + (s % 5 === 0 ? ' major' : '');
      mark.style.left = (60 + s * CONFIG.PX_PER_SEC) + 'px';
      ruler.appendChild(mark);
      if (s % 5 === 0) {
        const label = document.createElement('div');
        label.className = 'ruler-label';
        label.style.left = (60 + s * CONFIG.PX_PER_SEC) + 'px';
        label.textContent = utils.formatTime(s, true);
        ruler.appendChild(label);
      }
    }
  }

  // ====== INTERACTIONS ======
  function attachClipInteractions(el, clip) {
    const leftHandle = el.querySelector('.resize-handle.left');
    const rightHandle = el.querySelector('.resize-handle.right');
    const deleteBtn = el.querySelector('.clip-delete');

    el.addEventListener('mousedown', (e) => {
      if (e.target.classList.contains('resize-handle')) return;
      if (e.target === deleteBtn) return;
      selectClip(clip.id);

      const startX = e.clientX;
      const initialStart = clip.start;
      let moved = false;

      const onMove = (ev) => {
        const dx = ev.clientX - startX;
        const dSec = dx / CONFIG.PX_PER_SEC;
        if (Math.abs(dx) > 3) moved = true;
        clip.start = Math.max(0, initialStart + dSec);

        const others = state.clips.filter(c => c.id !== clip.id).sort((a, b) => a.start - b.start);
        for (const other of others) {
          if (clip.start < other.start + other.duration && clip.start + clip.duration > other.start) {
            if (Math.abs(clip.start - (other.start + other.duration)) < Math.abs((clip.start + clip.duration) - other.start)) {
              clip.start = other.start + other.duration;
            } else {
              clip.start = other.start - clip.duration;
              if (clip.start < 0) clip.start = other.start + other.duration;
            }
          }
        }
        Leon.renderTimeline();
      };
      const onUp = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        if (moved) utils.setStatus(`Moved clip`);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });

    [leftHandle, rightHandle].forEach(handle => {
      handle.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        selectClip(clip.id);
        const isLeft = handle === leftHandle;
        const startX = e.clientX;
        const initialStart = clip.start;
        const initialDur = clip.duration;

        const onMove = (ev) => {
          const dx = ev.clientX - startX;
          const dSec = dx / CONFIG.PX_PER_SEC;
          if (isLeft) {
            const newStart = Math.max(0, initialStart + dSec);
            const delta = newStart - initialStart;
            const newDur = initialDur - delta;
            if (newDur >= CONFIG.MIN_CLIP_DUR) {
              clip.start = newStart;
              clip.duration = newDur;
            }
          } else {
            clip.duration = Math.max(CONFIG.MIN_CLIP_DUR, initialDur + dSec);
          }
          Leon.renderTimeline();
        };
        const onUp = () => {
          window.removeEventListener('mousemove', onMove);
          window.removeEventListener('mouseup', onUp);
          utils.setStatus(`Resized clip to ${clip.duration.toFixed(2)}s`);
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
      });
    });

    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      state.clips = state.clips.filter(c => c.id !== clip.id);
      state.transitions = state.transitions.filter(t => t.afterClipId !== clip.id);
      state.selectedClipId = null;
      Leon.renderTimeline();
      utils.setStatus('Deleted clip');
    });
  }

  function selectClip(id) {
    state.selectedClipId = id;
    Leon.renderTimeline();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
})();
