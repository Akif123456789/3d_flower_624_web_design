import { useEffect, useRef, useState } from 'react';
import type { FlowerSpec } from '../data/flowers';
import { renderFlowerSwatch } from '../utils/lilyScene';

interface FlowerSwatchProps {
  flower: FlowerSpec;
}

export function FlowerSwatch({ flower }: FlowerSwatchProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '180px' },
    );
    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || !canvasRef.current) return;
    renderFlowerSwatch(canvasRef.current, flower);
  }, [visible, flower]);

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-square rounded-lg overflow-hidden bg-dark-surface-container-lowest flex items-center justify-center"
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`w-full h-full block transition-opacity duration-200 ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
