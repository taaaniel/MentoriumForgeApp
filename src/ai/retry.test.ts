import { defaultSleep, withRetry } from './retry';
import { AiError } from './types';

const noSleep = jest.fn((_ms: number, _signal?: AbortSignal) => Promise.resolve());

beforeEach(() => noSleep.mockClear());

describe('withRetry', () => {
  it('retries retryable errors with exponential backoff', async () => {
    const fn = jest
      .fn<Promise<string>, [number]>()
      .mockRejectedValueOnce(new AiError('server', 'x', 500))
      .mockRejectedValueOnce(new AiError('rate_limited', 'x', 429))
      .mockResolvedValueOnce('ok');
    await expect(withRetry(fn, { baseDelayMs: 100, sleep: noSleep })).resolves.toBe('ok');
    expect(fn).toHaveBeenCalledTimes(3);
    expect(noSleep.mock.calls.map((c) => c[0])).toEqual([100, 200]);
  });

  it('gives up after `retries` extra attempts', async () => {
    const fn = jest.fn<Promise<string>, [number]>().mockRejectedValue(new AiError('network', 'x'));
    await expect(withRetry(fn, { retries: 2, sleep: noSleep })).rejects.toMatchObject({ code: 'network' });
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it.each(['unauthorized', 'bad_request', 'cancelled', 'invalid_response', 'not_configured'] as const)(
    'does not retry %s',
    async (code) => {
      const fn = jest.fn<Promise<string>, [number]>().mockRejectedValue(new AiError(code, 'x'));
      await expect(withRetry(fn, { sleep: noSleep })).rejects.toMatchObject({ code });
      expect(fn).toHaveBeenCalledTimes(1);
    },
  );

  it('does not retry non-AiError exceptions', async () => {
    const fn = jest.fn<Promise<string>, [number]>().mockRejectedValue(new Error('bug'));
    await expect(withRetry(fn, { sleep: noSleep })).rejects.toThrow('bug');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('honours an already-aborted signal', async () => {
    const controller = new AbortController();
    controller.abort();
    const fn = jest.fn<Promise<string>, [number]>().mockResolvedValue('ok');
    await expect(withRetry(fn, { signal: controller.signal, sleep: noSleep })).rejects.toMatchObject({ code: 'cancelled' });
    expect(fn).not.toHaveBeenCalled();
  });

  it('stops when aborted during backoff', async () => {
    const controller = new AbortController();
    const fn = jest.fn<Promise<string>, [number]>().mockRejectedValue(new AiError('server', 'x', 500));
    const pending = withRetry(fn, { signal: controller.signal, baseDelayMs: 10_000 });
    await Promise.resolve();
    controller.abort();
    await expect(pending).rejects.toMatchObject({ code: 'cancelled' });
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe('defaultSleep', () => {
  it('resolves after the delay', async () => {
    await expect(defaultSleep(1)).resolves.toBeUndefined();
  });
});
