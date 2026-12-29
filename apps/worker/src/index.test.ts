import { describe, expect, it } from 'vitest';
import { getNextStatusOnStart } from './index';

describe('@media/worker', () => {
  it('transitions jobs to PROCESSING on start', () => {
    expect(getNextStatusOnStart()).toBe('PROCESSING');
  });
});
