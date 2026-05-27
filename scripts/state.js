/**
 * Leon Video Editor — Global state + constants.
 * 모든 모듈은 전역 `Leon` 네임스페이스를 공유합니다.
 */
(function () {
  'use strict';

  const Leon = window.Leon = window.Leon || {};

  Leon.CONFIG = {
    PX_PER_SEC: 50,            // 타임라인 줌
    DEFAULT_IMG_DUR: 4,        // 이미지 클립 기본 길이 (초)
    TRANSITION_DUR: 1,         // 트랜지션 기본 길이 (초)
    MIN_CLIP_DUR: 0.3,         // 클립 최소 길이
    EXPORT: {
      FPS: 30,
      BITRATE: 5_000_000,
    },
  };

  /**
   * 해상도 프리셋. id 는 state.resolutionId 와 매칭.
   * width/height 는 익스포트 시 사용. aspectRatio 는 CSS 용.
   */
  Leon.RESOLUTIONS = [
    { id: '16-9',  label: '16:9 Landscape',  width: 1280, height: 720,  aspect: '16/9',  short: '16:9' },
    { id: '9-16',  label: '9:16 Portrait',   width: 720,  height: 1280, aspect: '9/16',  short: '9:16' },
    { id: '1-1',   label: '1:1 Square',      width: 1080, height: 1080, aspect: '1/1',   short: '1:1'  },
    { id: '4-3',   label: '4:3 Classic',     width: 1280, height: 960,  aspect: '4/3',   short: '4:3'  },
    { id: '4-5',   label: '4:5 Portrait',    width: 1080, height: 1350, aspect: '4/5',   short: '4:5'  },
    { id: '21-9',  label: '21:9 Cinematic',  width: 1680, height: 720,  aspect: '21/9',  short: '21:9' },
  ];

  /**
   * 단일 진실의 원천 (Single Source of Truth)
   * assets       : { id, name, type:'image'|'video', url, duration, thumb }
   * clips        : { id, assetId, start, duration, trimStart }
   * transitions  : { id, afterClipId, type, duration }
   */
  Leon.state = {
    assets: [],
    clips: [],
    transitions: [],
    selectedClipId: null,
    playhead: 0,
    playing: false,
    playStartedAt: 0,
    rafId: null,
    resolutionId: '16-9',
  };

  Leon.getResolution = function () {
    return Leon.RESOLUTIONS.find(r => r.id === Leon.state.resolutionId) || Leon.RESOLUTIONS[0];
  };

  // ====== UTILITIES ======
  Leon.utils = {
    uid(prefix) {
      return prefix + '_' + Math.random().toString(36).slice(2, 9);
    },
    formatTime(sec, short = false) {
      if (!isFinite(sec) || sec < 0) sec = 0;
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      const cs = Math.floor((sec * 100) % 100);
      if (short) return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
    },
    setStatus(msg) {
      const el = document.getElementById('status-msg');
      if (el) el.textContent = msg;
    },
    getTimelineEnd() {
      if (!Leon.state.clips.length) return 0;
      return Math.max(...Leon.state.clips.map(c => c.start + c.duration));
    },
    clamp(v, min, max) {
      return Math.max(min, Math.min(max, v));
    },
  };
})();
