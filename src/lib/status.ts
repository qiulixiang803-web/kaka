"use client";
import { useEffect, useState } from "react";

export type Status = { vision: boolean; chat: boolean; removeBg: boolean; demo: boolean };

let cache: Status | null = null;
let pending: Promise<Status> | null = null;

export function fetchStatus(): Promise<Status> {
  if (cache) return Promise.resolve(cache);
  if (!pending)
    pending = fetch("/api/status")
      .then((r) => r.json())
      .catch(() => ({ vision: false, chat: false, removeBg: false, demo: true }))
      .then((s: Status) => (cache = s));
  return pending;
}

export function useStatus(): Status {
  const [s, setS] = useState<Status>(cache ?? { vision: false, chat: false, removeBg: false, demo: false });
  useEffect(() => {
    fetchStatus().then(setS);
  }, []);
  return s;
}
