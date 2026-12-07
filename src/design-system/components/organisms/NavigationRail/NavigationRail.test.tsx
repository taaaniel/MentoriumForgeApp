import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider } from '../../../themes';
import { NAVIGATION_FIXTURE } from '../BottomNavigation/fixtures';
import { NavigationRail } from './NavigationRail';
import { resolveNavigationRailItemAppearance } from './NavigationRail.styles';

function Light({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}

describe('NavigationRail', () => {
  it('renders header slot and selected tab', async () => {
    await render(
      <NavigationRail
        destinations={NAVIGATION_FIXTURE}
        selectedKey="index"
        onSelect={() => {}}
        header={<Text>Mento</Text>}
      />,
      { wrapper: Light },
    );
    expect(screen.getByText('Mento')).toBeOnTheScreen();
    expect(screen.getByTestId('nav-index')).toBeSelected();
  });

  it('calls onSelect', async () => {
    const onSelect = jest.fn();
    await render(<NavigationRail destinations={NAVIGATION_FIXTURE} selectedKey="index" onSelect={onSelect} />, {
      wrapper: Light,
    });
    await fireEvent.press(screen.getByTestId('nav-more'));
    expect(onSelect).toHaveBeenCalledWith('more');
  });

  it('selected item uses action/primary fill with onAction content', () => {
    for (const theme of [lightTheme, darkTheme]) {
      const selected = resolveNavigationRailItemAppearance({ selected: true, focusVisible: false }, theme);
      const idle = resolveNavigationRailItemAppearance({ selected: false, focusVisible: false }, theme);
      expect(selected.background).toBe(theme.colors.action.primary);
      expect(selected.icon).toBe(theme.colors.text.onAction);
      expect(idle.background).toBeNull();
      expect(idle.label).toBe(theme.colors.text.onTeal);
    }
  });
});
