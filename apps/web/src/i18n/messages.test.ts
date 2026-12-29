import { describe, expect, it } from 'vitest';
import { getMessages, resolveLocale } from './messages';

describe('i18n', () => {
  it('resolves pt-BR by default and supports en', () => {
    expect(resolveLocale(undefined)).toBe('pt-BR');
    expect(resolveLocale('pt-BR,pt;q=0.9')).toBe('pt-BR');
    expect(resolveLocale('en-US,en;q=0.9')).toBe('en');
  });

  it('returns localized messages for pt-BR and en', () => {
    expect(getMessages('pt-BR').home.eyebrow).toBe('Vídeo sob Demanda');
    expect(getMessages('en').home.eyebrow).toBe('Video on Demand');
  });
});
