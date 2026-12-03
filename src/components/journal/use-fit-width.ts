"use client";
import { useCallback, useRef, useState } from "react";

/** 在容器内以 9:16 等比放下画布，返回显示宽度（callback ref，容器晚挂载也能测到） */
export function useFitWidth<T extends HTMLElement>(ratio = 1920 / 1080) {
  const [w, setW] = useState(0);
  const ro = useRef<ResizeObserver | null>(null);
  const ref = useCallback(
    (el: T | null) => {
      ro.current?.disconnect();
      if (!el) return;
      const measure = () => {
        const r = el.getBoundingClientRect();
        setW(Math.floor(Math.min(r.width - 16, (r.height - 16) / ratio)));
      };
      ro.current = new ResizeObserver(measure);
      ro.current.observe(el);
      measure();
    },
    [ratio],
  );
  return [ref, w] as const;
}
