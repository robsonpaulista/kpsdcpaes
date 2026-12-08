"use client";

import { useCallback, useEffect, useState } from "react";
import type { FactoryMotionLevel } from "./factory-animation.types";

const STORAGE_KEY = "dc_factory_motion_level";

function readPreference(): FactoryMotionLevel {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === "off" || raw === "subtle" || raw === "immersive") return raw;
  } catch {
    /* ignore */
  }
  return "subtle";
}

export function useFactoryMotionLevel() {
  const [level, setLevelState] = useState<FactoryMotionLevel>("subtle");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setLevelState(readPreference());
    setReady(true);
  }, []);

  const setLevel = useCallback((next: FactoryMotionLevel) => {
    setLevelState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  const cycleLevel = useCallback(() => {
    setLevelState((prev) => {
      const order: FactoryMotionLevel[] = ["off", "subtle", "immersive"];
      const next = order[(order.indexOf(prev) + 1) % order.length]!;
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  return { level: ready ? level : "subtle", setLevel, cycleLevel, ready };
}
