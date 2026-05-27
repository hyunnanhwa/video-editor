/**
 * Leon Video Editor — Export
 *
 * 타임라인을 캔버스에 프레임 단위로 렌더링한 뒤 MediaRecorder로
 * WebM(VP9/VP8) 파일로 저장합니다. 트랜지션은 transitions.js의
 * drawTransitionCanvas로 미리보기와 동일하게 그려집니다.
 */
(function () {
  'use strict';
  const Leon = window.Leon;
  const { state, utils, CONFIG } = Leon;
  const E = CONFIG.EXPORT;

  let exportModal, exportBtn, exportCanvas, exportProgressBar,
      exportStatusEl, exportStartBtn, exportCancelBtn;

  const exportState = {
    cancelled: false,
    inProgress: false,
  };

  Leon.initExport = function () {
    exportModal = document.getElementById('export-modal');
    exportBtn = document.getElementById('export-btn');
    exportCanvas = document.getElementById('export-canvas');
    exportProgressBar = document.getElementById('export-progress-bar');
    exportStatusEl = document.getElementById('export-status');
    exportStartBtn = document.getElementById('export-start');
    exportCancelBtn = document.getElementById('export-cancel');

    exportBtn.addEventListener('click', openModal);
    exportCancelBtn.addEventListener('click', () => {
      if (exportState.inProgress) {
        exportState.cancelled = true;
      } else {
        exportModal.classList.remove('active');
      }
    });
    exportStartBtn.addEventListener('click', () => {
      if (exportState.inProgress) return;
      doExport().catch(err => {
        console.error('Export failed:', err);
        setExportStatus('⚠ Export failed — see console', 0);
        exportState.inProgress = false;
        exportStartBtn.disabled = false;
        exportStartBtn.textContent = 'Retry';
      });
    });
  };

  function openModal() {
    if (!state.clips.length) {
      utils.setStatus('Add clips to the timeline before exporting');
      return;
    }
    // 모달 열 때마다 현재 해상도를 캔버스에 적용
    Leon.applyResolution();
    const r = Leon.getResolution();
    const modalSub = document.getElementById('modal-sub');
    if (modalSub) modalSub.textContent = `— Render ${r.width}×${r.height} (${r.short}) to WEBM —`;

    exportModal.classList.add('active');
    exportState.cancelled = false;
    exportState.inProgress = false;
    exportProgressBar.style.width = '0%';
    exportStatusEl.innerHTML = `Ready to export · ` +
      `<span style="color:var(--accent)">${utils.formatTime(utils.getTimelineEnd())}</span> total ` +
      `<span class="pct">0%</span>`;
    exportStartBtn.disabled = false;
    exportStartBtn.textContent = 'Start Export';
    exportCancelBtn.textContent = 'Cancel';
    const ctx = exportCanvas.getContext('2d');
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
  }

  async function doExport() {
    exportState.inProgress = true;
    exportState.cancelled = false;
    exportStartBtn.disabled = true;
    exportStartBtn.textContent = 'Exporting...';

    setExportStatus('Preparing media...', 0);
    const mediaMap = await prepareExportMedia();

    const stream = exportCanvas.captureStream(E.FPS);
    const mimeCandidates = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    let mimeType = '';
    for (const m of mimeCandidates) {
      if (MediaRecorder.isTypeSupported(m)) { mimeType = m; break; }
    }
    if (!mimeType) {
      setExportStatus('⚠ This browser does not support WebM recording', 0);
      exportState.inProgress = false;
      exportStartBtn.disabled = false;
      exportStartBtn.textContent = 'Start Export';
      return;
    }

    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: E.BITRATE });
    const chunks = [];
    recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    const recordingDone = new Promise(resolve => { recorder.onstop = resolve; });
    recorder.start(200);

    const totalSec = utils.getTimelineEnd();
    const totalFrames = Math.ceil(totalSec * E.FPS);
    const ctx = exportCanvas.getContext('2d');
    const frameDuration = 1000 / E.FPS;
    const startTime = performance.now();

    for (let f = 0; f < totalFrames; f++) {
      if (exportState.cancelled) break;

      const t = f / E.FPS;
      await drawExportFrame(ctx, t, mediaMap);

      const pct = Math.round((f / totalFrames) * 100);
      setExportStatus(`Rendering frame ${f + 1} / ${totalFrames}`, pct);

      const targetTime = startTime + (f + 1) * frameDuration;
      const now = performance.now();
      const wait = Math.max(8, targetTime - now);
      await new Promise(r => setTimeout(r, wait));
    }

    recorder.stop();
    await recordingDone;

    for (const m of Object.values(mediaMap)) {
      if (m.video) { try { m.video.pause(); } catch (e) { /* ignore */ } }
    }

    if (exportState.cancelled) {
      setExportStatus('Export cancelled', 0);
      exportState.inProgress = false;
      exportStartBtn.disabled = false;
      exportStartBtn.textContent = 'Start Export';
      return;
    }

    const blob = new Blob(chunks, { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    a.download = `leon_export_${ts}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    setExportStatus(`✓ Done — ${(blob.size / 1024 / 1024).toFixed(2)} MB`, 100);
    exportState.inProgress = false;
    exportStartBtn.disabled = false;
    exportStartBtn.textContent = 'Export Again';
    exportCancelBtn.textContent = 'Close';
    utils.setStatus(`✓ Exported leon_export_${ts}.webm`);
  }

  function setExportStatus(msg, pct) {
    exportProgressBar.style.width = pct + '%';
    exportStatusEl.innerHTML = `${msg} <span class="pct">${pct}%</span>`;
  }

  async function prepareExportMedia() {
    const map = {};
    for (const asset of state.assets) {
      if (asset.type === 'image') {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = asset.url;
        await new Promise(res => {
          if (img.complete && img.naturalWidth) return res();
          img.onload = () => res();
          img.onerror = () => res();
        });
        map[asset.id] = { type: 'image', image: img };
      } else {
        const v = document.createElement('video');
        v.crossOrigin = 'anonymous';
        v.src = asset.url;
        v.muted = true;
        v.playsInline = true;
        v.preload = 'auto';
        await new Promise(res => {
          const done = () => res();
          v.oncanplay = done;
          v.onerror = done;
          setTimeout(done, 3000);
        });
        map[asset.id] = { type: 'video', video: v };
      }
    }
    return map;
  }

  async function drawExportFrame(ctx, t, mediaMap) {
    const r = Leon.getResolution();
    const W = r.width, H = r.height;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    const trans = Leon.getTransitionAt(t);
    const clip = Leon.getClipAt(t);

    if (trans && trans.fromClip && trans.toClip) {
      const fromMedia = mediaMap[trans.fromClip.assetId];
      const toMedia = mediaMap[trans.toClip.assetId];
      if (fromMedia && toMedia) {
        const fromLocal = (trans.fromClip.start + trans.fromClip.duration) - (trans.fromClip.trimStart || 0);
        await syncVideoTime(fromMedia, Math.min(fromLocal, (fromMedia.video?.duration || 0) - 0.05));
        await syncVideoTime(toMedia, 0);
        Leon.drawTransitionCanvas(ctx, fromMedia, toMedia, trans.tr.type, trans.progress, W, H);
        return;
      }
    }

    if (clip) {
      const media = mediaMap[clip.assetId];
      if (media) {
        if (media.type === 'video') {
          const localTime = t - clip.start + (clip.trimStart || 0);
          await syncVideoTime(media, Math.min(localTime, (media.video.duration || 0) - 0.05));
        }
        Leon.drawMediaContain(ctx, media, W, H);
      }
    }
  }

  function syncVideoTime(media, time) {
    if (media.type !== 'video') return Promise.resolve();
    const v = media.video;
    if (!v) return Promise.resolve();
    time = Math.max(0, Math.min(time, (v.duration || 0) - 0.01));
    if (Math.abs(v.currentTime - time) < 0.05) return Promise.resolve();
    return new Promise(resolve => {
      let done = false;
      const handler = () => {
        if (done) return;
        done = true;
        v.removeEventListener('seeked', handler);
        resolve();
      };
      v.addEventListener('seeked', handler);
      try { v.currentTime = time; } catch (e) { handler(); }
      setTimeout(handler, 300);
    });
  }
})();
