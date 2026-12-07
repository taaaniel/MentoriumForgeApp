import type { ReactElement, ReactNode } from 'react';
import { Platform } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider } from '../../../themes';
import type { Theme } from '../../../themes';
import { Badge } from './Badge';
import { createBadgeStyles, resolveBadgeMarkerColor } from './Badge.styles';
import type { BadgeStatus } from './Badge.types';

function LightThemeProvider({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}

const renderUi = (ui: ReactElement) => render(ui, { wrapper: LightThemeProvider });

describe('Badge', () => {
  it('shows a visible label and exposes it as the accessible name', async () => {
    await renderUi(<Badge label="Ukończono" status="success" testID="b" />);
    expect(screen.getByText('Ukończono')).toBeOnTheScreen();
    expect(screen.getByTestId('b')).toHaveAccessibleName('Ukończono');
  });

  it('is not interactive', async () => {
    await renderUi(<Badge label="Błąd" status="error" />);
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
  });

  it('hides the decorative marker from assistive tech and colours it by status', async () => {
    await renderUi(<Badge label="Błąd" status="error" testID="b" />);
    expect(screen.queryByTestId('b-marker')).not.toBeOnTheScreen();
    const marker = screen.getByTestId('b-marker', { includeHiddenElements: true });
    expect(marker).toHaveStyle({ color: lightTheme.colors.status.error });
  });

  it('prefers an explicit accessibilityLabel', async () => {
    await renderUi(<Badge label="Offline" status="offline" accessibilityLabel="Status: brak połączenia" testID="b" />);
    expect(screen.getByTestId('b')).toHaveAccessibleName('Status: brak połączenia');
  });

  it('does not truncate long labels', async () => {
    const long = 'Synchronizacja postępów nauki zostanie wznowiona po połączeniu z internetem';
    await renderUi(<Badge label={long} />);
    expect(screen.getByText(long)).not.toHaveProp('numberOfLines');
  });
});

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('Badge tokens (%s theme)', (_scheme, theme: Theme) => {
  const c = theme.colors;

  it.each<[BadgeStatus, string]>([
    ['info', c.status.info],
    ['success', c.status.success],
    ['warning', c.status.warning],
    ['error', c.status.error],
    ['offline', c.action.accent],
  ])('resolves the %s marker to its theme token', (status, expected) => {
    expect(resolveBadgeMarkerColor(status, theme)).toBe(expected);
  });

  it('uses Figma container and label tokens', () => {
    const styles = createBadgeStyles(theme);
    expect(styles.container).toMatchObject({
      backgroundColor: c.surface.soft,
      borderColor: c.border.subtle,
      paddingHorizontal: theme.spacing[12],
      paddingVertical: theme.spacing[8],
      gap: theme.spacing[8],
    });
    expect(styles.label).toMatchObject({ ...theme.typography.labelSmall, color: c.text.primary });
    expect(styles.marker).toMatchObject(theme.typography.labelMedium);
  });
});

describe('Badge on web (DS-QA-08)', () => {
  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'web');
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('does not put aria-label on the role-less container; the visible label is the name', async () => {
    await renderUi(<Badge label="Ukończono" status="success" testID="b" />);
    const badge = screen.getByTestId('b');
    expect(badge).not.toHaveProp('accessibilityLabel');
    expect(badge).not.toHaveProp('accessibilityRole');
    expect(screen.getByText('Ukończono')).toBeOnTheScreen();
    expect(screen.queryByTestId('b-name', { includeHiddenElements: true })).not.toBeOnTheScreen();
  });

  it('renders a custom accessibilityLabel as screen-reader-only text', async () => {
    await renderUi(<Badge label="Offline" status="offline" accessibilityLabel="Status: brak połączenia" testID="b" />);
    expect(screen.getByTestId('b-name')).toHaveTextContent('Status: brak połączenia');
    expect(screen.getByText('Offline', { includeHiddenElements: true })).toHaveProp('aria-hidden', true);
  });
});
