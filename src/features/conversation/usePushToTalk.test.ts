import { act, renderHook } from '@testing-library/react-native';

import { TAP_THRESHOLD_MS, usePushToTalk } from './usePushToTalk';

async function setup() {
  let t = 0;
  const pressIn = jest.fn();
  const pressOut = jest.fn();
  const hook = await renderHook(
    ({ phase }: { phase: 'idle' | 'recording' }) => usePushToTalk({ phase, pressIn, pressOut }, () => t),
    { initialProps: { phase: 'idle' as 'idle' | 'recording' } },
  );
  return { hook, pressIn, pressOut, advance: (ms: number) => (t += ms) };
}

describe('usePushToTalk', () => {
  it('hold: pressIn on press, pressOut on release', async () => {
    const { hook, pressIn, pressOut, advance } = await setup();
    await act(async () => hook.result.current.onPressIn());
    advance(TAP_THRESHOLD_MS + 100);
    await act(async () => hook.result.current.onPressOut());
    expect(pressIn).toHaveBeenCalledTimes(1);
    expect(pressOut).toHaveBeenCalledTimes(1);
  });

  it('tap toggles: first tap keeps recording, second tap stops', async () => {
    const { hook, pressIn, pressOut, advance } = await setup();
    await act(async () => hook.result.current.onPressIn());
    advance(100);
    await act(async () => hook.result.current.onPressOut());
    expect(pressOut).not.toHaveBeenCalled();
    await hook.rerender({ phase: 'recording' });
    advance(1000);
    await act(async () => hook.result.current.onPressIn());
    expect(pressOut).toHaveBeenCalledTimes(1);
    await act(async () => hook.result.current.onPressOut());
    expect(pressOut).toHaveBeenCalledTimes(1);
    expect(pressIn).toHaveBeenCalledTimes(1);
  });

  it('ignores a release after recording was cancelled while held', async () => {
    const { hook, pressIn, pressOut, advance } = await setup();
    await act(async () => hook.result.current.onPressIn());
    await hook.rerender({ phase: 'recording' });
    await hook.rerender({ phase: 'idle' });
    advance(50);
    await act(async () => hook.result.current.onPressOut());
    await act(async () => hook.result.current.onPressIn());
    expect(pressIn).toHaveBeenCalledTimes(2);
    expect(pressOut).not.toHaveBeenCalled();
  });

  it('leaves toggle mode when recording ends by itself', async () => {
    const { hook, pressIn, pressOut, advance } = await setup();
    await act(async () => hook.result.current.onPressIn());
    advance(50);
    await act(async () => hook.result.current.onPressOut());
    await hook.rerender({ phase: 'recording' });
    await hook.rerender({ phase: 'idle' });
    await act(async () => hook.result.current.onPressIn());
    expect(pressIn).toHaveBeenCalledTimes(2);
    expect(pressOut).not.toHaveBeenCalled();
  });
});
