"use client";

import clsx from "clsx";
import { type ReactNode, useEffect, useRef } from "react";

interface HeroParallaxProps {
  className?: string;
  children: ReactNode;
}

export const HeroParallax = ({ className, children }: HeroParallaxProps) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = containerRef.current;

    if (!element) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (motionQuery.matches) return;

    // Write transforms directly to each plane instead of an inherited CSS variable
    // on the root, avoiding style recalculation across every descendant per frame.
    const sky = element.querySelector<HTMLElement>(".hero-parallax-sky");
    const copy = element.querySelector<HTMLElement>(".hero-parallax-copy");
    const product = element.querySelector<HTMLElement>(".hero-parallax-product");
    const ridge = element.querySelector<HTMLElement>(".hero-parallax-ridge-media");
    const logos = element.querySelector<HTMLElement>(".hero-parallax-logos");

    let frameId = 0;
    let targetProgress = 0;
    let currentProgress = 0;
    let isCompact = window.innerWidth < 768;

    const applyProgress = (p: number) => {
      if (isCompact) {
        if (sky) {
          sky.style.transform = `translate3d(0, ${(p * 70).toFixed(2)}px, 0) scale(${(1.01 + p * 0.04).toFixed(4)})`;
        }
        if (copy) {
          copy.style.transform = `translate3d(0, ${(p * 26).toFixed(2)}px, 0)`;
          copy.style.opacity = Math.max(0, 1 - p * 0.9).toFixed(4);
        }
        if (product) {
          product.style.transform = `translate3d(0, ${(p * -20).toFixed(2)}px, 0)`;
        }
        if (ridge) {
          ridge.style.transform = `translate3d(0, ${(p * 12).toFixed(2)}px, 0) scale(${(1 + p * 0.045).toFixed(4)})`;
        }
      } else {
        if (sky) {
          sky.style.transform = `translate3d(0, ${(p * 140).toFixed(2)}px, 0) scale(${(1.02 + p * 0.07).toFixed(4)})`;
        }
        if (copy) {
          copy.style.transform = `translate3d(0, ${(p * 52).toFixed(2)}px, 0) scale(${(1 - p * 0.045).toFixed(4)})`;
          copy.style.opacity = Math.max(0, 1 - p * 1.05).toFixed(4);
        }
        if (product) {
          product.style.transform = `translate3d(0, ${(p * -48).toFixed(2)}px, 0) scale(${(1 + p * 0.028).toFixed(4)})`;
        }
        if (ridge) {
          ridge.style.transform = `translate3d(0, ${(p * 26).toFixed(2)}px, 0) scale(${(1 + p * 0.065).toFixed(4)})`;
        }
      }

      if (logos) {
        logos.style.transform = `translate3d(0, ${(p * 14).toFixed(2)}px, 0)`;
      }
    };

    const step = () => {
      currentProgress += (targetProgress - currentProgress) * 0.16;

      if (Math.abs(targetProgress - currentProgress) < 0.0005) {
        currentProgress = targetProgress;
      }

      applyProgress(currentProgress);

      if (currentProgress !== targetProgress) {
        frameId = window.requestAnimationFrame(step);
      } else {
        frameId = 0;
      }
    };

    const readProgress = () => {
      const bounds = element.getBoundingClientRect();
      const total = Math.max(bounds.height * 0.9, 1);

      return Math.min(1, Math.max(0, -bounds.top / total));
    };

    const handleScroll = () => {
      targetProgress = readProgress();

      if (!frameId) {
        frameId = window.requestAnimationFrame(step);
      }
    };

    const handleResize = () => {
      isCompact = window.innerWidth < 768;
      handleScroll();
    };

    // Snap immediately on mount/reload so a restored scroll position never animates the hero.
    targetProgress = readProgress();
    currentProgress = targetProgress;
    applyProgress(currentProgress);

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      if (frameId) window.cancelAnimationFrame(frameId);
      for (const node of [sky, copy, product, ridge, logos]) {
        if (node) {
          node.style.transform = "";
          node.style.opacity = "";
        }
      }
    };
  }, []);

  return (
    <div ref={containerRef} className={clsx("hero-parallax-root", className)}>
      {children}
    </div>
  );
};
