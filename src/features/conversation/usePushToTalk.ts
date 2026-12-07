import { useCallback, useEffect, useRef } from 'react';

import type { VoicePhase } from '../voice';

/** Presses shorter than this count as a tap (toggle) instead of a hold. */
export const TAP_THRESHOLD_MS = 350;

export interface PushToTalkSource {
  readonly phase: VoicePhase;
  pressIn(): void;
  pressOut(): void;
}

/**
 * Push-to-talk gestures: hold = talk while pressed; quick tap = start, next tap = stop
 * (for users who cannot hold the button).
 */
export function usePushToTalk(source: PushToTalkSource, now: () => number = Date.now) {
  const { phase, pressIn, pressOut } = source;
  const downAt = useRef<number | null>(null);
  const toggled = useRef(false);
  const swallowRelease = useRef(false);
  const lastPhase = useRef<VoicePhase>(phase);

  // Tap-started recording ended on its own (cancel, error, mute): leave toggle mode.
  useEffect(() => {
    if ((lastPhase.current === 'recording' && phase !== 'recording') || phase === 'error' || phase === 'muted') {
      toggled.current = false;
      downAt.current = null;
    }
    lastPhase.current = phase;
  }, [phase]);

  const onPressIn = useCallback(() => {
    if (toggled.current) {
      toggled.current = false;
      swallowRelease.current = true;
      pressOut();
      return;
    }
    downAt.current = now();
    pressIn();
  }, [pressIn, pressOut, now]);

  const onPressOut = useCallback(() => {
    if (swallowRelease.current) {
      swallowRelease.current = false;
      return;
    }
    const start = downAt.current;
    downAt.current = null;
    if (start === null) return;
    if (now() - start < TAP_THRESHOLD_MS) {
      toggled.current = true;
      return;
    }
    pressOut();
  }, [pressOut, now]);

  return { onPressIn, onPressOut, listening: phase === 'recording' };
}
