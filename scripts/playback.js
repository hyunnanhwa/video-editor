/**
 * Leon Video Editor — Playback controls
 * 재생/정지/이전·다음 클립, playhead 애니메이션, 키보드 단축키.
 */
(function () {
  'use strict';
  const Leon = window.Leon;
  const { state, utils, CONFIG } = Leon;

  let playBtn, playIcon, pauseIcon, stopBtn, prevClipBtn, nextClipBtn;

  Leon.initPlayback = function () {
    playBtn = document.getElementById('play-btn');
    playIcon = document.getElementById('play-icon');
    pauseIcon = document.getElementById('pause-icon');
    stopBtn = document.getElementById('stop-btn');
    prevClipBtn = document.getElementById('prev-clip');
    nextClipBtn = document.getElementById('next-clip');

    playBtn.addEventListener('click', togglePlay);
    stopBtn.addEventListener('click', () => {
      state.playing = false;
      state.playhead = 0;
      updatePlayIcon();
      Leon.renderPreview();
      updatePlayhead();
    });
    prevClipBtn.addEventListener('click', () => {
      const sorted = [...state.clips].sort((a, b) => a.start - b.start);
      const prev = [...sorted].reverse().find(c => c.start < state.playhead - 0.01);
      state.playhead = prev ? prev.start : 0;
      Leon.renderPreview();
      updatePlayhead();
    });
    nextClipBtn.addEventListener('click', () => {
      const sorted = [...state.clips].sort((a, b) => a.start - b.start);
      const next = sorted.find(c => c.start > state.playhead + 0.01);
      if (next) state.playhead = next.start;
      Leon.renderPreview();
      updatePlayhead();
    });

    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'Delete' || e.code === 'Backspace') {
        if (state.selectedClipId) {
          state.clips = state.clips.filter(c => c.id !== state.selectedClipId);
          state.transitions = state.transitions.filter(t => t.afterClipId !== state.selectedClipId);
          state.selectedClipId = null;
          Leon.renderTimeline();
          utils.setStatus('Deleted clip');
        }
      }
    });
  };

  function togglePlay() {
    if (!state.clips.length) return;
    if (state.playhead >= utils.getTimelineEnd()) state.playhead = 0;
    state.playing = !state.playing;
    if (state.playing) {
      state.playStartedAt = performance.now() - state.playhead * 1000;
      tick();
    }
    updatePlayIcon();
  }

  function tick() {
    if (!state.playing) return;
    const elapsed = (performance.now() - state.playStartedAt) / 1000;
    state.playhead = elapsed;
    if (state.playhead >= utils.getTimelineEnd()) {
      state.playhead = utils.getTimelineEnd();
      state.playing = false;
      updatePlayIcon();
      Leon.renderPreview();
      updatePlayhead();
      document.getElementById('preview-status').textContent = '— END —';
      return;
    }
    Leon.renderPreview();
    updatePlayhead();
    state.rafId = requestAnimationFrame(tick);
  }

  function updatePlayIcon() {
    if (!playIcon || !pauseIcon) return;
    playIcon.style.display = state.playing ? 'none' : 'block';
    pauseIcon.style.display = state.playing ? 'block' : 'none';
  }

  function updatePlayhead() {
    const playhead = document.getElementById('playhead');
    if (!playhead) return;
    const trackOffset = 60;
    playhead.style.left = (trackOffset + state.playhead * CONFIG.PX_PER_SEC) + 'px';
  }

  Leon.togglePlay = togglePlay;
  Leon.updatePlayIcon = updatePlayIcon;
  Leon.updatePlayhead = updatePlayhead;
})();
