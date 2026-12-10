import { describe, expect, it } from 'vitest';
import { localNumbers } from './numbers';

describe('numbers written the way the language writes them', () => {
  it('puts a comma in French and leaves English alone', () => {
    expect(localNumbers('bouge de 2.914 unités ; le pack s’arrête à 1.5.', 'fr')).toBe('bouge de 2,914 unités ; le pack s’arrête à 1,5.');
    expect(localNumbers('moves 2.914 units', 'en')).toBe('moves 2.914 units');
  });

  it('puts a space that never breaks before % in French only', () => {
    expect(localNumbers('57% ; viser 69%–115%', 'fr')).toBe('57\u00a0% ; viser 69\u00a0%–115\u00a0%');
    expect(localNumbers('57%', 'en')).toBe('57%');
  });

  it('keeps three decimals at most, and ranges', () => {
    expect(localNumbers('13.75421 ; 0.96–1.12', 'fr')).toBe('13,754 ; 0,96–1,12');
  });

  it('leaves ids, colours and whole numbers as they are', () => {
    expect(localNumbers('clip "peek" p1.translate v1.2 #1a2b3c 450 ms', 'fr')).toBe('clip "peek" p1.translate v1.2 #1a2b3c 450 ms');
  });
});
