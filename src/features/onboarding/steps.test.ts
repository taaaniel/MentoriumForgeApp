import {
  composeGoals,
  nextStep,
  parseReminderTime,
  previousStep,
  splitGoals,
  stepHref,
  stepProgress,
  toggleGoal,
  validateDisplayName,
} from './steps';

describe('onboarding steps', () => {
  it('walks forward and back', () => {
    expect(nextStep('welcome')).toBe('profile');
    expect(nextStep('permissions')).toBeNull();
    expect(previousStep('profile')).toBe('welcome');
    expect(previousStep('welcome')).toBeNull();
  });
  it('maps hrefs', () => {
    expect(stepHref('welcome')).toBe('/onboarding');
    expect(stepHref('provider')).toBe('/onboarding/provider');
  });
  it('numbers steps without the welcome screen', () => {
    expect(stepProgress('profile')).toEqual({ current: 1, total: 6 });
    expect(stepProgress('permissions')).toEqual({ current: 6, total: 6 });
  });
});

describe('goals', () => {
  it('toggles', () => {
    expect(toggleGoal(['.NET'], 'Angielski')).toEqual(['.NET', 'Angielski']);
    expect(toggleGoal(['.NET', 'Angielski'], '.NET')).toEqual(['Angielski']);
  });
  it('adds a trimmed custom goal once', () => {
    expect(composeGoals(['Angielski'], '  Python ')).toEqual(['Angielski', 'Python']);
    expect(composeGoals(['Angielski'], 'angielski')).toEqual(['Angielski']);
    expect(composeGoals([], '   ')).toEqual([]);
  });
  it('splits stored goals', () => {
    expect(splitGoals(['.NET', 'Python'])).toEqual({ selected: ['.NET'], custom: 'Python' });
  });
});

describe('validation', () => {
  it('display name', () => {
    expect(validateDisplayName('  ')).not.toBeNull();
    expect(validateDisplayName('Tomek')).toBeNull();
    expect(validateDisplayName('x'.repeat(41))).not.toBeNull();
  });
  it('reminder time', () => {
    expect(parseReminderTime('7:30')).toBe('07:30');
    expect(parseReminderTime('1830')).toBe('18:30');
    expect(parseReminderTime('18.05')).toBe('18:05');
    expect(parseReminderTime('24:00')).toBeNull();
    expect(parseReminderTime('ab')).toBeNull();
  });
});
