import { describe, expect, it } from 'vitest';
import { getFloorTheme } from './sprites';

describe('floor themes', () => {
  it('maps all ten floors to the compressed visual arc', () => {
    expect(
      Array.from({ length: 10 }, (_, index) => getFloorTheme(index + 1)),
    ).toEqual([
      'blue',
      'blue',
      'stone',
      'stone',
      'stone',
      'bone',
      'bone',
      'bone',
      'red',
      'red',
    ]);
  });
});
