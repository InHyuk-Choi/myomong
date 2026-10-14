'use client';

import { useEffect } from 'react';

// 마우스를 따라다니는 보라색 반짝이(트윙클) 효과.
// 터치 기기나 '동작 줄이기' 설정에서는 자동으로 꺼집니다.
export default function SparkleCursor() {
  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reduce) return;

    const layer = document.createElement('div');
    layer.setAttribute('aria-hidden', 'true');
    Object.assign(layer.style, {
      position: 'fixed',
      inset: '0',
      pointerEvents: 'none',
      zIndex: '9999',
      overflow: 'hidden',
    });
    document.body.appendChild(layer);

    const glyphs = ['✦', '✧', '⋆', '✵', '·'];
    const colors = ['#a78bfa', '#c4b5fd', '#8b5cf6', '#e9d5ff', '#f0abfc'];
    let last = 0;
    let alive = 0;
    const MAX = 60;

    function spawn(x, y) {
      if (alive > MAX) return;
      const s = document.createElement('span');
      const size = 8 + Math.random() * 12;
      const dx = (Math.random() - 0.5) * 36;
      const dy = 16 + Math.random() * 30;
      const rot = (Math.random() - 0.5) * 120;
      s.textContent = glyphs[(Math.random() * glyphs.length) | 0];
      Object.assign(s.style, {
        position: 'absolute',
        left: x + 'px',
        top: y + 'px',
        fontSize: size + 'px',
        lineHeight: '1',
        color: colors[(Math.random() * colors.length) | 0],
        textShadow: '0 0 6px rgba(167,139,250,0.9)',
        transform: 'translate(-50%, -50%) scale(1) rotate(0deg)',
        opacity: '1',
        transition: 'transform 700ms cubic-bezier(.2,.7,.2,1), opacity 700ms ease',
        willChange: 'transform, opacity',
      });
      layer.appendChild(s);
      alive++;
      requestAnimationFrame(() => {
        s.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0) rotate(${rot}deg)`;
        s.style.opacity = '0';
      });
      setTimeout(() => { s.remove(); alive--; }, 740);
    }

    function onMove(e) {
      const now = performance.now();
      if (now - last < 28) return;
      last = now;
      spawn(e.clientX, e.clientY);
    }

    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      layer.remove();
    };
  }, []);

  return null;
}
