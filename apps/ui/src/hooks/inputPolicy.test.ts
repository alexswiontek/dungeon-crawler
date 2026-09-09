import { describe, expect, it } from 'vitest';
import type { GameGatewayLifecycle } from '@/game/GameGateway';
import {
  ATTACK_COOLDOWN_MS,
  CombatInputPolicy,
  MOVE_THROTTLE_MS,
  permitsGameInput,
} from './inputPolicy';

describe('combat input policy', () => {
  it.each([
    ['move', 'attack'],
    ['attack', 'move'],
  ] as const)(
    'lets the first %s input win over an immediate %s input',
    (first, second) => {
      const now = 1_000;
      const policy = new CombatInputPolicy(() => now);

      expect(policy.accept(first)).toBe(true);
      expect(policy.accept(second)).toBe(false);
    },
  );

  it('rejects the other action at 79 ms without extending the exclusion window', () => {
    let now = 1_000;
    const policy = new CombatInputPolicy(() => now);

    expect(policy.accept('move')).toBe(true);
    now += 79;
    expect(policy.accept('attack')).toBe(false);
    now += 1;
    expect(policy.accept('attack')).toBe(true);
  });

  it('accepts the other action at the 80 ms boundary', () => {
    let now = 1_000;
    const policy = new CombatInputPolicy(() => now);

    expect(policy.accept('attack')).toBe(true);
    now += MOVE_THROTTLE_MS;
    expect(policy.accept('move')).toBe(true);
  });

  it('keeps repeated movement on its 80 ms throttle', () => {
    let now = 1_000;
    const policy = new CombatInputPolicy(() => now);

    expect(policy.accept('move')).toBe(true);
    now += MOVE_THROTTLE_MS - 1;
    expect(policy.accept('move')).toBe(false);
    now += 1;
    expect(policy.accept('move')).toBe(true);
  });

  it('keeps repeated ranged attacks on their 400 ms cooldown', () => {
    let now = 1_000;
    const policy = new CombatInputPolicy(() => now);

    expect(policy.accept('attack')).toBe(true);
    now += ATTACK_COOLDOWN_MS - 1;
    expect(policy.accept('attack')).toBe(false);
    now += 1;
    expect(policy.accept('attack')).toBe(true);
  });

  it('permits input only for active games in interactive gateway states', () => {
    const interactive: GameGatewayLifecycle[] = [
      { kind: 'playing' },
      { kind: 'action-in-flight', queued: false },
      { kind: 'conflict-resynchronized', message: 'Synchronized' },
      { kind: 'command-failed', message: 'Rejected' },
    ];
    const blocked: GameGatewayLifecycle[] = [
      { kind: 'loading' },
      { kind: 'retry-required', message: 'Retry', retryAt: null },
      { kind: 'won', revision: 1 },
      { kind: 'dead', revision: 1 },
    ];

    for (const lifecycle of interactive) {
      expect(permitsGameInput('active', lifecycle)).toBe(true);
      expect(permitsGameInput('dead', lifecycle)).toBe(false);
      expect(permitsGameInput('won', lifecycle)).toBe(false);
    }
    for (const lifecycle of blocked) {
      expect(permitsGameInput('active', lifecycle)).toBe(false);
    }
  });
});
