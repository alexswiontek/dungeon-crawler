import type { GameStatus } from '@dungeon-crawler/domain/model';
import type { GameGatewayLifecycle } from '@/game/GameGateway';

export const MOVE_THROTTLE_MS = 80;
export const ATTACK_COOLDOWN_MS = 400;
export const CROSS_ACTION_EXCLUSION_MS = MOVE_THROTTLE_MS;

export type CombatInputType = 'move' | 'attack';

export function permitsGameInput(
  status: GameStatus,
  lifecycle: GameGatewayLifecycle,
): boolean {
  return (
    status === 'active' &&
    (lifecycle.kind === 'playing' ||
      lifecycle.kind === 'action-in-flight' ||
      lifecycle.kind === 'conflict-resynchronized' ||
      lifecycle.kind === 'command-failed')
  );
}

export class CombatInputPolicy {
  private lastMoveAt = Number.NEGATIVE_INFINITY;
  private lastAttackAt = Number.NEGATIVE_INFINITY;
  private lastAccepted: { type: CombatInputType; at: number } | null = null;

  constructor(private readonly now: () => number = () => performance.now()) {}

  accept(type: CombatInputType): boolean {
    const now = this.now();
    const ownInterval = type === 'move' ? MOVE_THROTTLE_MS : ATTACK_COOLDOWN_MS;
    const ownLastAt = type === 'move' ? this.lastMoveAt : this.lastAttackAt;
    if (now - ownLastAt < ownInterval) return false;
    if (
      this.lastAccepted?.type !== type &&
      now - (this.lastAccepted?.at ?? Number.NEGATIVE_INFINITY) <
        CROSS_ACTION_EXCLUSION_MS
    ) {
      return false;
    }

    if (type === 'move') this.lastMoveAt = now;
    else this.lastAttackAt = now;
    this.lastAccepted = { type, at: now };
    return true;
  }
}
