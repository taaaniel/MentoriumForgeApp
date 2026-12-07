import type { Profile } from '@/domain';

import { tabDestinations } from './navigation';
import { resolveStartRoute } from './startRoute';

jest.mock('@/design-system/components/organisms/BottomNavigation', () => ({}));

const profile = (onboardingCompletedAt: string | null): Profile => ({
  id: 'p1',
  displayName: 'Ola',
  locale: 'pl',
  themePreference: 'system',
  learningGoals: [],
  onboardingCompletedAt,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

describe('shell', () => {
  it('redirects to onboarding until completed', () => {
    expect(resolveStartRoute(null)).toBe('/onboarding');
    expect(resolveStartRoute(profile(null))).toBe('/onboarding');
    expect(resolveStartRoute(profile('2026-01-02T00:00:00.000Z'))).toBe('/(tabs)');
  });
  it('maps tab routes in navigator order and skips unknown routes', () => {
    expect(tabDestinations(['index', 'agents', 'city', '(learning)', 'more']).map((d) => d.label)).toEqual([
      'Start',
      'Agenci',
      'Nauka',
      'Więcej',
    ]);
  });
});
