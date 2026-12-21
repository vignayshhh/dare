// The feed's 8.2s milestone choreography, measured against this preview card.
const DURATION = 8200;
const HEARTS = Array.from({ length: 28 }, (_, index) => ({
  left: 28 + ((index * 37) % 45),
  size: 8 + ((index * 7) % 8),
  delay: 3600 + (index % 14) * 90 + Math.floor(index / 14) * 380,
  duration: 900 + ((index * 83) % 360),
  drift: -10 + ((index * 17) % 21),
  driftMid: 4 - ((index * 11) % 9),
  rotate: -28 + ((index * 29) % 57),
  rotateMid: 12 - ((index * 19) % 25),
}));

export function createFeedMilestone({ layer, stickman, shower, media, avatar, reducedMotion }) {
  let jumpAnimation;
  let danceAnimations = [];
  let endTimer;
  let resizeObserver;

  function measure() {
    const layerRect = layer.getBoundingClientRect();
    const mediaBottom = media.getBoundingClientRect().bottom - layerRect.top;
    const jumpX = Math.max(0, layerRect.width * 0.5 - 36);
    const heartTravel = Math.max(70, mediaBottom - 90);
    layer.style.setProperty('--like-milestone-heart-travel', `${heartTravel}px`);
    layer.style.setProperty('--like-milestone-heart-travel-mid', `${heartTravel * 0.46}px`);
    const avatarRect = avatar.getBoundingClientRect();
    const head = stickman.querySelector('.like-milestone-head');
    const headSize = head?.offsetWidth || 50;
    stickman.style.transformOrigin = `36px ${headSize / 2}px`;
    return {
      jumpX,
      travel: Math.max(0, mediaBottom - 112),
      homeX: avatarRect.left + avatarRect.width / 2 - layerRect.left - 36,
      homeY: avatarRect.top + avatarRect.height / 2 - layerRect.top - 11 - headSize / 2,
      homeScale: avatarRect.width / headSize,
    };
  }

  function jumpFrames({ jumpX, travel, homeX, homeY, homeScale }) {
    return [
      { offset: 0, transform: `translate3d(${homeX}px, ${homeY}px, 0) scale(${homeScale})` },
      { offset: 0.08, transform: 'translate3d(0px, 0px, 0px)' },
      { offset: 0.115, transform: 'translate3d(0px, 5px, 0px)', easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
      { offset: 0.2, transform: `translate3d(${jumpX * 0.28}px, -28px, 0px)` },
      { offset: 0.32, transform: `translate3d(${jumpX * 0.56}px, -72px, 0px)`, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' },
      { offset: 0.43, transform: `translate3d(${jumpX * 0.82}px, ${travel - 76}px, 0px)` },
      { offset: 0.52, transform: `translate3d(${jumpX}px, ${travel + 7}px, 0px)`, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
      { offset: 0.565, transform: `translate3d(${jumpX}px, ${travel - 5}px, 0px)` },
      { offset: 0.61, transform: `translate3d(${jumpX}px, ${travel}px, 0px)` },
      ...Array.from({ length: 31 }, (_, index) => {
        const t = index / 30;
        const progress = t * t * t * (t * (6 * t - 15) + 10);
        const x = jumpX + (homeX - jumpX) * progress;
        const y = travel + (homeY - travel) * progress - 24 * Math.sin(Math.PI * progress);
        const scale = 1 + (homeScale - 1) * progress;
        return { offset: 0.88 + t * 0.1, transform: `translate3d(${x}px, ${y}px, 0) scale(${scale})` };
      }),
      { offset: 1, transform: `translate3d(${homeX}px, ${homeY}px, 0) scale(${homeScale})` },
    ];
  }

  function stop() {
    clearTimeout(endTimer);
    jumpAnimation?.cancel();
    danceAnimations.forEach(animation => animation.cancel());
    danceAnimations = [];
    resizeObserver?.disconnect();
    layer.classList.remove('is-visible');
    stickman.classList.remove('is-visible');
  }

  function play(milestone, heartColor) {
    stop();
    const dance = Math.floor(milestone / 50) % 2 === 0 ? 'shuffle' : 'groove';
    layer.dataset.dance = dance;
    stickman.dataset.dance = dance;
    shower.replaceChildren();
    for (const heart of HEARTS) {
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      icon.setAttribute('viewBox', '0 0 24 24');
      icon.setAttribute('width', String(heart.size));
      icon.setAttribute('height', String(heart.size));
      icon.setAttribute('aria-hidden', 'true');
      icon.classList.add('like-milestone-heart');
      icon.innerHTML = '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78Z"/>';
      Object.assign(icon.style, {
        left: `${heart.left}%`, color: heartColor, fill: heartColor,
        animationDelay: `${heart.delay}ms`, animationDuration: `${heart.duration}ms`,
        transition: 'fill 650ms ease, color 650ms ease',
      });
      icon.style.setProperty('--like-milestone-heart-drift', `${heart.drift}px`);
      icon.style.setProperty('--like-milestone-heart-drift-mid', `${heart.driftMid}px`);
      icon.style.setProperty('--like-milestone-heart-rotate', `${heart.rotate}deg`);
      icon.style.setProperty('--like-milestone-heart-rotate-mid', `${heart.rotateMid}deg`);
      shower.append(icon);
    }
    layer.classList.add('is-visible');
    stickman.classList.add('is-visible');
    let metrics = measure();
    stickman.style.transform = `translate3d(${metrics.homeX}px, ${metrics.homeY}px, 0) scale(${metrics.homeScale})`;
    if (!reducedMotion.matches && stickman.animate) {
      requestAnimationFrame(() => {
        if (!layer.classList.contains('is-visible')) return;
        jumpAnimation = stickman.animate(jumpFrames(metrics), { duration: DURATION, easing: 'linear', fill: 'both' });
        if (dance === 'shuffle') {
          const phrases = [
            ['.like-milestone-puppet', ['translate3d(0,0,0) rotate(0deg)', 'translate3d(-12px,-5px,0) rotate(-12deg)', 'translate3d(-6px,0,0) rotate(4deg)', 'translate3d(12px,-7px,0) rotate(12deg)', 'translate3d(6px,0,0) rotate(-4deg)', 'translate3d(-9px,-9px,0) rotate(-10deg)', 'translate3d(9px,-4px,0) rotate(10deg)', 'translate3d(0,0,0) rotate(0deg)']],
            ['.like-milestone-head', ['rotate(0deg)', 'rotate(9deg)', 'rotate(-5deg)', 'rotate(-9deg)', 'rotate(5deg)', 'rotate(8deg)', 'rotate(-8deg)', 'rotate(0deg)']],
            ['.like-milestone-arm-left', ['rotate(-32deg)', 'rotate(125deg)', 'rotate(145deg)', 'rotate(-12deg)', 'rotate(-45deg)', 'rotate(130deg)', 'rotate(115deg)', 'rotate(-32deg)']],
            ['.like-milestone-arm-right', ['rotate(32deg)', 'rotate(12deg)', 'rotate(45deg)', 'rotate(-125deg)', 'rotate(-145deg)', 'rotate(-130deg)', 'rotate(-115deg)', 'rotate(32deg)']],
            ['.like-milestone-leg-left', ['rotate(-58deg)', 'rotate(-18deg)', 'rotate(-72deg)', 'rotate(-90deg)', 'rotate(-58deg)', 'rotate(-12deg)', 'rotate(-85deg)', 'rotate(-58deg)']],
            ['.like-milestone-leg-right', ['rotate(58deg)', 'rotate(90deg)', 'rotate(58deg)', 'rotate(18deg)', 'rotate(72deg)', 'rotate(85deg)', 'rotate(12deg)', 'rotate(58deg)']],
          ];
          for (const [selector, transforms] of phrases) {
            const part = stickman.querySelector(selector);
            if (part) danceAnimations.push(part.animate(transforms.map(transform => ({ transform })), {
              delay: DURATION * 0.61, duration: DURATION * 0.27,
              easing: 'cubic-bezier(0.37, 0, 0.63, 1)', fill: 'none',
            }));
          }
        }
      });
      if ('ResizeObserver' in window) {
        resizeObserver = new ResizeObserver(() => {
          metrics = measure();
          jumpAnimation?.effect?.setKeyframes(jumpFrames(metrics));
        });
        resizeObserver.observe(layer);
        resizeObserver.observe(media);
      }
    }
    endTimer = setTimeout(stop, DURATION);
  }

  return { play, stop };
}
