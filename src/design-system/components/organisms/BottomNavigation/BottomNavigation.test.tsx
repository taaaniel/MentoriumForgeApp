import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider } from '../../../themes';
import { BottomNavigation } from './BottomNavigation';
import { resolveBottomNavigationItemAppearance } from './BottomNavigation.styles';
import { NAVIGATION_FIXTURE } from './fixtures';
import { isRegisteredIcon } from './navigationShared';

function Light({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}

describe('BottomNavigation', () => {
  it('exposes a tablist with one selected tab', async () => {
    await render(
      <BottomNavigation destinations={NAVIGATION_FIXTURE} selectedKey="agents" onSelect={() => {}} accessibilityLabel="Nawigacja" />,
      { wrapper: Light },
    );
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(4);
    expect(screen.getByTestId('nav-agents')).toBeSelected();
    expect(screen.getByTestId('nav-index')).not.toBeSelected();
    expect(screen.getByTestId('nav-more')).toHaveAccessibleName('Więcej');
  });

  it('calls onSelect with the destination key', async () => {
    const onSelect = jest.fn();
    await render(<BottomNavigation destinations={NAVIGATION_FIXTURE} selectedKey="index" onSelect={onSelect} />, {
      wrapper: Light,
    });
    await fireEvent.press(screen.getByTestId('nav-learn'));
    expect(onSelect).toHaveBeenCalledWith('learn');
  });

  it('maps states to theme tokens in light and dark', () => {
    for (const theme of [lightTheme, darkTheme]) {
      const selected = resolveBottomNavigationItemAppearance({ selected: true, focusVisible: false }, theme);
      const idle = resolveBottomNavigationItemAppearance({ selected: false, focusVisible: true }, theme);
      expect(selected.icon).toBe(theme.colors.action.accent);
      expect(idle.label).toBe(theme.colors.text.secondary);
      expect(idle.focusRing).toBe(true);
    }
  });

  it('recognises only registered icons', () => {
    expect(isRegisteredIcon('check')).toBe(true);
    expect(isRegisteredIcon('not-an-icon')).toBe(false);
    expect(isRegisteredIcon(undefined)).toBe(false);
  });
});
