/**
 * Leon Video Editor — Main entry
 * 모든 모듈을 초기화하고 데모 자산을 로드합니다.
 */
(function () {
  'use strict';
  const Leon = window.Leon;

  function init() {
    Leon.initAssetLibrary();
    Leon.initPreview();
    Leon.initTimeline();
    Leon.initPlayback();
    Leon.initExport();

    Leon.renderAssets();
    Leon.renderTimeline();
    Leon.updatePlayIcon();

    loadDemo();
  }

  // 데모 자산 (Unsplash). 네트워크 차단 환경이면 그냥 건너뜁니다.
  async function loadDemo() {
    const demoAssets = [
      { name: 'sunset_aerial.jpg',  url: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=800' },
      { name: 'city_lights.jpg',    url: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=800' },
      { name: 'mountain_peak.jpg',  url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800' },
      { name: 'ocean_wave.jpg',     url: 'https://images.unsplash.com/photo-1505142468610-359e7d316be0?w=800' },
    ];
    for (const d of demoAssets) {
      Leon.state.assets.push({
        id: Leon.utils.uid('a'),
        name: d.name,
        type: 'image',
        url: d.url,
        duration: 4,
        thumb: d.url,
      });
    }
    Leon.renderAssets();
    Leon.utils.setStatus('Demo assets loaded — drag them to the timeline to begin');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
