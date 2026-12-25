import { describe, expect, it } from 'vitest';
import { normalizeImportedTrails } from '@/lib/studyTrails';

function documentWithNumber(number: unknown) {
  return {
    trails: [{ name: 'Semana 1', tasks: [{ number, subject: 'Direito', topic: 'Constituição' }] }],
  };
}

describe('normalizeImportedTrails task numbers', () => {
  it('preserves integer task numbers', () => {
    expect(normalizeImportedTrails(documentWithNumber(12))[0].tasks[0].number).toBe(12);
  });

  it('preserves tasks without a number as null', () => {
    expect(normalizeImportedTrails(documentWithNumber(null))[0].tasks[0].number).toBeNull();
  });

  it.each(['12', 1.5, undefined, NaN, Infinity, {}, true])('rejects an invalid task number: %s', (number) => {
    expect(() => normalizeImportedTrails(documentWithNumber(number))).toThrow('número inválido');
  });
});