"use client";

import { useEffect, useRef } from "react";

/**
 * Bends whatever is behind the parent element at its rim, like the edge of a lens.
 * Only Chromium can run an SVG filter on a backdrop; other browsers keep the CSS blur.
 */
export function Refract({ bezel = 18, strength = 28, blur = 3 }: { bezel?: number; strength?: number; blur?: number }) {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const host = marker.current?.parentElement;
    const chromium = "userAgentData" in navigator;
    if (!host || !chromium || matchMedia("(prefers-reduced-transparency: reduce)").matches) return;

    const id = `refract-${Math.random().toString(36).slice(2, 8)}`;
    const holder = document.createElement("div");
    holder.setAttribute("aria-hidden", "true");
    holder.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    document.body.append(holder);
    let size = "";

    const build = () => {
      const w = host.offsetWidth;
      const h = host.offsetHeight;
      if (!w || !h || size === `${w}x${h}`) return;
      size = `${w}x${h}`;
      const r = Math.min(parseFloat(getComputedStyle(host).borderTopLeftRadius) || 0, w / 2, h / 2);
      const cv = document.createElement("canvas");
      cv.width = w;
      cv.height = h;
      const ctx = cv.getContext("2d")!;
      const img = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          // distance to the rounded rectangle's edge, and the direction to it
          const px = x + 0.5 - w / 2;
          const py = y + 0.5 - h / 2;
          const qx = Math.abs(px) - (w / 2 - r);
          const qy = Math.abs(py) - (h / 2 - r);
          let nx = 0;
          let ny = 0;
          let d: number;
          if (qx > 0 && qy > 0) {
            const l = Math.hypot(qx, qy);
            nx = qx / l;
            ny = qy / l;
            d = r - l;
          } else if (qx > qy) {
            nx = 1;
            d = r - qx;
          } else {
            ny = 1;
            d = r - qy;
          }
          const k = Math.max(0, 1 - Math.max(0, d) / bezel) ** 2;
          const i = (y * w + x) * 4;
          img.data[i] = 128 - Math.sign(px) * nx * k * 127;
          img.data[i + 1] = 128 - Math.sign(py) * ny * k * 127;
          img.data[i + 2] = 128;
          img.data[i + 3] = 255;
        }
      ctx.putImageData(img, 0, 0);
      holder.innerHTML = `<svg width="0" height="0"><filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${cv.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="map"/><feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="soft"/><feDisplacementMap in="soft" in2="map" scale="${strength}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
      host.style.backdropFilter = `url(#${id}) saturate(1.5)`;
    };

    const ro = new ResizeObserver(build);
    ro.observe(host);
    return () => {
      ro.disconnect();
      holder.remove();
      host.style.backdropFilter = "";
    };
  }, [bezel, strength, blur]);

  return <span ref={marker} hidden />;
}
