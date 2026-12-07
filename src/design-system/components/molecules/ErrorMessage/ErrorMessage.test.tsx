import type { ReactElement, ReactNode } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { render, screen, userEvent } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider } from '../../../themes';
import type { Theme } from '../../../themes';
import { buildErrorAnnouncement, ErrorMessage } from './ErrorMessage';
import { resolveErrorMessageColors } from './ErrorMessage.styles';

function LightThemeProvider({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}

const renderError = (ui: ReactElement) => render(ui, { wrapper: LightThemeProvider });

const offline = {
  eyebrow: 'Offline',
  title: 'Brak połączenia',
  description: 'Sprawdź sieć lub użyj modelu lokalnego.',
} as const;
const announcement = 'Offline. Brak połączenia. Sprawdź sieć lub użyj modelu lokalnego.';

describe('ErrorMessage', () => {
  it('exposes the copy as one alert with a text announcement (not colour alone)', async () => {
    await renderError(<ErrorMessage {...offline} />);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveAccessibleName(announcement);
    expect(alert).toHaveProp('accessibilityLiveRegion', 'polite');
    expect(screen.getByText('Brak połączenia')).toBeOnTheScreen();
  });

  it('announces assertively when blocking', async () => {
    await renderError(<ErrorMessage {...offline} blocking />);
    expect(screen.getByRole('alert')).toHaveProp('accessibilityLiveRegion', 'assertive');
  });

  it('keeps the recovery action outside the alert and focusable', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await renderError(<ErrorMessage {...offline} action={{ label: 'Spróbuj ponownie', onPress }} />);
    await user.press(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alert')).toHaveAccessibleName(announcement);
  });

  describe('on iOS', () => {
    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', 'ios');
    });

    it('announces the message on mount and when it changes', async () => {
      const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
      // jest-expo already mocks AccessibilityInfo; drop calls from earlier tests (default OS is ios).
      announce.mockClear();
      const { rerender } = await renderError(<ErrorMessage {...offline} />);
      expect(announce).toHaveBeenCalledWith(announcement);

      await rerender(<ErrorMessage {...offline} title="Nadal brak połączenia" />);
      expect(announce).toHaveBeenLastCalledWith(
        'Offline. Nadal brak połączenia. Sprawdź sieć lub użyj modelu lokalnego.',
      );
      expect(announce).toHaveBeenCalledTimes(2);
      announce.mockRestore();
    });
  });

  describe('on web', () => {
    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', 'web');
    });

    it('uses role=status with polite aria-live, role=alert when blocking', async () => {
      const { rerender } = await renderError(<ErrorMessage {...offline} testID="err" />);
      const message = screen.getByTestId('err-message');
      expect(message).toHaveProp('role', 'status');
      expect(message).toHaveProp('aria-live', 'polite');

      await rerender(<ErrorMessage {...offline} testID="err" blocking />);
      expect(screen.getByTestId('err-message')).toHaveProp('role', 'alert');
      expect(screen.getByTestId('err-message')).toHaveProp('aria-live', 'assertive');
    });
  });
});

describe('buildErrorAnnouncement', () => {
  it('joins present parts', () => {
    expect(buildErrorAnnouncement(undefined, 'Błąd', '')).toBe('Błąd');
  });
});

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('ErrorMessage tokens (%s theme)', (_scheme, theme: Theme) => {
  it('uses the Figma card tokens', () => {
    expect(resolveErrorMessageColors(theme)).toEqual({
      background: theme.components.card.fill,
      border: theme.colors.border.subtle,
      eyebrow: theme.colors.action.accent,
      title: theme.colors.text.primary,
      description: theme.colors.text.secondary,
    });
  });
});
