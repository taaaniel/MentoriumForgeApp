import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Active session time: ticks once per second while enabled, not paused by the
 * user and the app is in the foreground (background time is not learning time).
 */
export function useActiveTimer(initialSeconds: number, enabled: boolean) {
  const [seconds, setSeconds] = useState(initialSeconds);
  const [paused, setPaused] = useState(false);
  const [foreground, setForeground] = useState(AppState.currentState !== 'background');

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => setForeground(state === 'active'));
    return () => subscription.remove();
  }, []);

  const running = enabled && !paused && foreground;

  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [running]);

  const togglePause = useCallback(() => setPaused((p) => !p), []);
  const reset = useCallback((value: number) => setSeconds(value), []);

  return { seconds, paused, running, togglePause, reset };
}
