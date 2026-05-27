/**
 * Leon Video Editor — Transitions
 *
 * 트랜지션 30종을 정의합니다. 각 트랜지션은 두 가지 렌더 모드를 가집니다:
 *   - applyDOM(fromEl, toEl, p) : 미리보기 (CSS 기반)
 *   - drawCanvas(ctx, fromMedia, toMedia, p, dims) : 익스포트 (Canvas 기반)
 *
 * 두 모드 결과가 시각적으로 동일하도록 동일한 수식을 사용합니다.
 */
(function () {
  'use strict';
  const Leon = window.Leon = window.Leon || {};

  Leon.TRANSITIONS = [
    'Dissolve', 'Fade In', 'Fade Out', 'Cross Fade',
    'Slide Left', 'Slide Right', 'Slide Up', 'Slide Down',
    'Push Left', 'Push Right', 'Push Up', 'Push Down',
    'Wipe Left', 'Wipe Right', 'Wipe Up', 'Wipe Down',
    'Iris Open', 'Iris Close', 'Zoom In', 'Zoom Out',
    'Spin CW', 'Spin CCW', 'Flip H', 'Flip V',
    'Pixelate', 'Blur Out', 'Whip Pan', 'Glitch',
    'Burn', 'Static',
  ];

  // ============================================================
  // DOM-based (preview)
  // ============================================================
  Leon.applyTransitionDOM = function (fromEl, toEl, type, p) {
    // Reset
    [fromEl, toEl].forEach(el => {
      el.style.opacity = '1';
      el.style.transform = '';
      el.style.clipPath = '';
      el.style.filter = '';
    });

    const t = clamp01(p);

    switch (type) {
      case 'Dissolve':
      case 'Cross Fade':
      case 'Fade In':
      case 'Fade Out':
        toEl.style.opacity = t;
        fromEl.style.opacity = 1 - t;
        break;
      case 'Slide Left':
        toEl.style.transform = `translateX(${(1 - t) * 100}%)`;
        break;
      case 'Slide Right':
        toEl.style.transform = `translateX(${-(1 - t) * 100}%)`;
        break;
      case 'Slide Up':
        toEl.style.transform = `translateY(${(1 - t) * 100}%)`;
        break;
      case 'Slide Down':
        toEl.style.transform = `translateY(${-(1 - t) * 100}%)`;
        break;
      case 'Push Left':
        fromEl.style.transform = `translateX(${-t * 100}%)`;
        toEl.style.transform = `translateX(${(1 - t) * 100}%)`;
        break;
      case 'Push Right':
        fromEl.style.transform = `translateX(${t * 100}%)`;
        toEl.style.transform = `translateX(${-(1 - t) * 100}%)`;
        break;
      case 'Push Up':
        fromEl.style.transform = `translateY(${-t * 100}%)`;
        toEl.style.transform = `translateY(${(1 - t) * 100}%)`;
        break;
      case 'Push Down':
        fromEl.style.transform = `translateY(${t * 100}%)`;
        toEl.style.transform = `translateY(${-(1 - t) * 100}%)`;
        break;
      case 'Wipe Left':
        toEl.style.clipPath = `inset(0 0 0 ${(1 - t) * 100}%)`;
        break;
      case 'Wipe Right':
        toEl.style.clipPath = `inset(0 ${(1 - t) * 100}% 0 0)`;
        break;
      case 'Wipe Up':
        toEl.style.clipPath = `inset(${(1 - t) * 100}% 0 0 0)`;
        break;
      case 'Wipe Down':
        toEl.style.clipPath = `inset(0 0 ${(1 - t) * 100}% 0)`;
        break;
      case 'Iris Open':
        toEl.style.clipPath = `circle(${t * 75}% at 50% 50%)`;
        break;
      case 'Iris Close':
        fromEl.style.clipPath = `circle(${(1 - t) * 75}% at 50% 50%)`;
        break;
      case 'Zoom In':
        toEl.style.opacity = t;
        toEl.style.transform = `scale(${0.3 + t * 0.7})`;
        break;
      case 'Zoom Out':
        fromEl.style.transform = `scale(${1 + t * 1.5})`;
        fromEl.style.opacity = 1 - t;
        toEl.style.opacity = t;
        break;
      case 'Spin CW':
        toEl.style.transform = `rotate(${(1 - t) * 360}deg) scale(${t})`;
        toEl.style.opacity = t;
        break;
      case 'Spin CCW':
        toEl.style.transform = `rotate(${-(1 - t) * 360}deg) scale(${t})`;
        toEl.style.opacity = t;
        break;
      case 'Flip H':
        if (t < 0.5) {
          fromEl.style.transform = `scaleX(${1 - t * 2})`;
          toEl.style.opacity = 0;
        } else {
          fromEl.style.opacity = 0;
          toEl.style.transform = `scaleX(${(t - 0.5) * 2})`;
        }
        break;
      case 'Flip V':
        if (t < 0.5) {
          fromEl.style.transform = `scaleY(${1 - t * 2})`;
          toEl.style.opacity = 0;
        } else {
          fromEl.style.opacity = 0;
          toEl.style.transform = `scaleY(${(t - 0.5) * 2})`;
        }
        break;
      case 'Pixelate':
        fromEl.style.filter = `blur(${t * 20}px) contrast(${1 + t})`;
        toEl.style.opacity = t;
        toEl.style.filter = `blur(${(1 - t) * 20}px)`;
        break;
      case 'Blur Out':
        fromEl.style.filter = `blur(${t * 30}px)`;
        fromEl.style.opacity = 1 - t;
        toEl.style.opacity = t;
        break;
      case 'Whip Pan': {
        const blur = Math.sin(t * Math.PI) * 8;
        fromEl.style.transform = `translateX(${-t * 150}%)`;
        fromEl.style.filter = `blur(${blur}px)`;
        toEl.style.transform = `translateX(${(1 - t) * 150}%)`;
        toEl.style.filter = `blur(${blur}px)`;
        break;
      }
      case 'Glitch': {
        const jitter = (Math.random() - 0.5) * 8 * Math.sin(t * Math.PI);
        toEl.style.opacity = t;
        toEl.style.transform = `translate(${jitter}px, ${jitter * 0.5}px)`;
        toEl.style.filter = `hue-rotate(${Math.random() * 360}deg)`;
        fromEl.style.opacity = 1 - t;
        fromEl.style.transform = `translate(${-jitter}px, ${-jitter * 0.5}px)`;
        break;
      }
      case 'Burn':
        fromEl.style.filter = `brightness(${1 + t * 3}) contrast(${1 + t * 2}) sepia(${t})`;
        fromEl.style.opacity = 1 - t;
        toEl.style.opacity = t;
        break;
      case 'Static':
        fromEl.style.filter = `contrast(${1 + t * 2}) brightness(${1 - t * 0.3})`;
        fromEl.style.opacity = 1 - t;
        toEl.style.opacity = t;
        toEl.style.filter = `contrast(${1 + (1 - t) * 2})`;
        break;
      default:
        toEl.style.opacity = t;
        fromEl.style.opacity = 1 - t;
    }
  };

  // ============================================================
  // Canvas-based (export)
  // ============================================================
  Leon.drawTransitionCanvas = function (ctx, fromMedia, toMedia, type, p, W, H) {
    const t = clamp01(p);

    // 헬퍼: 미디어를 contain 방식으로 그리기 (옵션 적용)
    const drawBase = (media, opts = {}) => {
      ctx.save();
      if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
      if (opts.translateX || opts.translateY) {
        ctx.translate(opts.translateX || 0, opts.translateY || 0);
      }
      if (opts.scale && opts.scale !== 1) {
        ctx.translate(W / 2, H / 2);
        ctx.scale(opts.scale, opts.scale);
        ctx.translate(-W / 2, -H / 2);
      }
      if (opts.rotate) {
        ctx.translate(W / 2, H / 2);
        ctx.rotate(opts.rotate);
        ctx.translate(-W / 2, -H / 2);
      }
      if (opts.clip) {
        ctx.beginPath();
        opts.clip(ctx);
        ctx.clip();
      }
      if (opts.filter) ctx.filter = opts.filter;
      Leon.drawMediaContain(ctx, media, W, H);
      ctx.restore();
      ctx.filter = 'none';
    };

    switch (type) {
      case 'Dissolve':
      case 'Cross Fade':
      case 'Fade In':
      case 'Fade Out':
        drawBase(fromMedia, { alpha: 1 - t });
        drawBase(toMedia, { alpha: t });
        break;
      case 'Slide Left':
        drawBase(fromMedia);
        drawBase(toMedia, { translateX: (1 - t) * W });
        break;
      case 'Slide Right':
        drawBase(fromMedia);
        drawBase(toMedia, { translateX: -(1 - t) * W });
        break;
      case 'Slide Up':
        drawBase(fromMedia);
        drawBase(toMedia, { translateY: (1 - t) * H });
        break;
      case 'Slide Down':
        drawBase(fromMedia);
        drawBase(toMedia, { translateY: -(1 - t) * H });
        break;
      case 'Push Left':
        drawBase(fromMedia, { translateX: -t * W });
        drawBase(toMedia, { translateX: (1 - t) * W });
        break;
      case 'Push Right':
        drawBase(fromMedia, { translateX: t * W });
        drawBase(toMedia, { translateX: -(1 - t) * W });
        break;
      case 'Push Up':
        drawBase(fromMedia, { translateY: -t * H });
        drawBase(toMedia, { translateY: (1 - t) * H });
        break;
      case 'Push Down':
        drawBase(fromMedia, { translateY: t * H });
        drawBase(toMedia, { translateY: -(1 - t) * H });
        break;
      case 'Wipe Left':
        drawBase(fromMedia);
        drawBase(toMedia, { clip: (c) => c.rect((1 - t) * W, 0, t * W, H) });
        break;
      case 'Wipe Right':
        drawBase(fromMedia);
        drawBase(toMedia, { clip: (c) => c.rect(0, 0, t * W, H) });
        break;
      case 'Wipe Up':
        drawBase(fromMedia);
        drawBase(toMedia, { clip: (c) => c.rect(0, (1 - t) * H, W, t * H) });
        break;
      case 'Wipe Down':
        drawBase(fromMedia);
        drawBase(toMedia, { clip: (c) => c.rect(0, 0, W, t * H) });
        break;
      case 'Iris Open':
        drawBase(fromMedia);
        drawBase(toMedia, { clip: (c) => c.arc(W / 2, H / 2, t * Math.hypot(W, H) / 2, 0, Math.PI * 2) });
        break;
      case 'Iris Close':
        drawBase(toMedia);
        drawBase(fromMedia, { clip: (c) => c.arc(W / 2, H / 2, (1 - t) * Math.hypot(W, H) / 2, 0, Math.PI * 2) });
        break;
      case 'Zoom In':
        drawBase(fromMedia);
        drawBase(toMedia, { alpha: t, scale: 0.3 + t * 0.7 });
        break;
      case 'Zoom Out':
        drawBase(fromMedia, { alpha: 1 - t, scale: 1 + t * 1.5 });
        drawBase(toMedia, { alpha: t });
        break;
      case 'Spin CW':
        drawBase(fromMedia);
        drawBase(toMedia, { alpha: t, rotate: (1 - t) * Math.PI * 2, scale: t });
        break;
      case 'Spin CCW':
        drawBase(fromMedia);
        drawBase(toMedia, { alpha: t, rotate: -(1 - t) * Math.PI * 2, scale: t });
        break;
      case 'Flip H':
        if (t < 0.5) {
          ctx.save();
          ctx.translate(W / 2, 0);
          ctx.scale(1 - t * 2, 1);
          ctx.translate(-W / 2, 0);
          Leon.drawMediaContain(ctx, fromMedia, W, H);
          ctx.restore();
        } else {
          ctx.save();
          ctx.translate(W / 2, 0);
          ctx.scale((t - 0.5) * 2, 1);
          ctx.translate(-W / 2, 0);
          Leon.drawMediaContain(ctx, toMedia, W, H);
          ctx.restore();
        }
        break;
      case 'Flip V':
        if (t < 0.5) {
          ctx.save();
          ctx.translate(0, H / 2);
          ctx.scale(1, 1 - t * 2);
          ctx.translate(0, -H / 2);
          Leon.drawMediaContain(ctx, fromMedia, W, H);
          ctx.restore();
        } else {
          ctx.save();
          ctx.translate(0, H / 2);
          ctx.scale(1, (t - 0.5) * 2);
          ctx.translate(0, -H / 2);
          Leon.drawMediaContain(ctx, toMedia, W, H);
          ctx.restore();
        }
        break;
      case 'Pixelate':
      case 'Blur Out':
        drawBase(fromMedia, { alpha: 1 - t, filter: `blur(${t * 20}px)` });
        drawBase(toMedia, { alpha: t });
        break;
      case 'Whip Pan': {
        const blur = Math.sin(t * Math.PI) * 8;
        drawBase(fromMedia, { translateX: -t * W * 1.5, filter: `blur(${blur}px)` });
        drawBase(toMedia, { translateX: (1 - t) * W * 1.5, filter: `blur(${blur}px)` });
        break;
      }
      case 'Glitch': {
        const jitter = (Math.random() - 0.5) * 16 * Math.sin(t * Math.PI);
        drawBase(fromMedia, { alpha: 1 - t, translateX: -jitter });
        drawBase(toMedia, { alpha: t, translateX: jitter });
        break;
      }
      case 'Burn':
        drawBase(fromMedia, { alpha: 1 - t, filter: `brightness(${1 + t * 2}) sepia(${t})` });
        drawBase(toMedia, { alpha: t });
        break;
      case 'Static':
        drawBase(fromMedia, { alpha: 1 - t, filter: `contrast(${1 + t * 1.5})` });
        drawBase(toMedia, { alpha: t, filter: `contrast(${1 + (1 - t) * 1.5})` });
        break;
      default:
        drawBase(fromMedia, { alpha: 1 - t });
        drawBase(toMedia, { alpha: t });
    }
  };

  /**
   * 캔버스에 미디어를 object-fit: cover 방식으로 그리기.
   * (캔버스 영역을 꽉 채우고, 비율이 다르면 짧은 변 기준으로 일부 잘라냄)
   * 두 모드(미리보기 / 익스포트)의 결과가 동일하게 보이도록 합니다.
   */
  Leon.drawMediaContain = function (ctx, media, W, H) {
    const src = media.type === 'image' ? media.image : media.video;
    if (!src) return;
    const sw = src.naturalWidth || src.videoWidth || W;
    const sh = src.naturalHeight || src.videoHeight || H;
    if (!sw || !sh) return;
    const srcRatio = sw / sh;
    const dstRatio = W / H;
    // object-fit: cover
    let sx, sy, sWidth, sHeight;
    if (srcRatio > dstRatio) {
      // 소스가 더 넓음 → 좌우를 잘라냄
      sHeight = sh;
      sWidth = sh * dstRatio;
      sx = (sw - sWidth) / 2;
      sy = 0;
    } else {
      // 소스가 더 길쭉함 → 상하를 잘라냄
      sWidth = sw;
      sHeight = sw / dstRatio;
      sx = 0;
      sy = (sh - sHeight) / 2;
    }
    try {
      ctx.drawImage(src, sx, sy, sWidth, sHeight, 0, 0, W, H);
    } catch (e) { /* ignore */ }
  };

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
})();
