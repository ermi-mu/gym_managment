import type { AssignedPlan, DayOfWeek } from '@/api/workoutPlans';
import { markDayComplete, unmarkDayComplete, toggleExerciseComplete } from '@/api/workoutPlans';

export type OfflineActionType = 'MARK_DAY' | 'UNMARK_DAY' | 'TOGGLE_EXERCISE';

export interface OfflineWorkoutAction {
  id: string;
  type: OfflineActionType;
  planId: number;
  dayOfWeek?: DayOfWeek;
  exerciseId?: number;
  timestamp: number;
}

const PLAN_CACHE_PREFIX = 'fitops.cached_workout_plan.';
const QUEUE_PREFIX = 'fitops.offline_workout_queue.';

function planCacheKey(userId?: string | number): string {
  return `${PLAN_CACHE_PREFIX}${userId ?? 'guest'}`;
}

function queueCacheKey(userId?: string | number): string {
  return `${QUEUE_PREFIX}${userId ?? 'guest'}`;
}

/**
 * Save active workout plan to localStorage for offline access.
 */
export function saveCachedWorkoutPlan(userId: string | number | undefined, planData: AssignedPlan | null): void {
  if (!userId || !planData) return;
  try {
    localStorage.setItem(planCacheKey(userId), JSON.stringify(planData));
  } catch (err) {
    console.error('[Offline Storage] Failed to cache workout plan:', err);
  }
}

/**
 * Get cached workout plan from localStorage.
 */
export function getCachedWorkoutPlan(userId: string | number | undefined): AssignedPlan | null {
  if (!userId) return null;
  try {
    const raw = localStorage.getItem(planCacheKey(userId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Get pending offline action queue.
 */
export function getPendingOfflineActions(userId: string | number | undefined): OfflineWorkoutAction[] {
  if (!userId) return [];
  try {
    const raw = localStorage.getItem(queueCacheKey(userId));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Enqueue a pending completion action when offline.
 */
export function enqueueOfflineAction(
  userId: string | number | undefined,
  action: Omit<OfflineWorkoutAction, 'id' | 'timestamp'>
): OfflineWorkoutAction[] {
  if (!userId) return [];
  try {
    const current = getPendingOfflineActions(userId);
    const newAction: OfflineWorkoutAction = {
      ...action,
      id: `${action.type}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: Date.now(),
    };
    const updated = [...current, newAction];
    localStorage.setItem(queueCacheKey(userId), JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.error('[Offline Storage] Failed to enqueue offline action:', err);
    return getPendingOfflineActions(userId);
  }
}

/**
 * Clear offline action queue.
 */
export function clearPendingOfflineActions(userId: string | number | undefined): void {
  if (!userId) return;
  try {
    localStorage.removeItem(queueCacheKey(userId));
  } catch {
    // Ignore
  }
}

/**
 * Process all pending offline actions against backend APIs when back online.
 */
export async function syncOfflineWorkoutActions(
  userId: string | number | undefined
): Promise<{ success: boolean; syncedCount: number }> {
  if (!userId) return { success: true, syncedCount: 0 };

  const actions = getPendingOfflineActions(userId);
  if (actions.length === 0) return { success: true, syncedCount: 0 };

  let syncedCount = 0;
  const remainingActions: OfflineWorkoutAction[] = [];

  for (const action of actions) {
    try {
      let ok = false;
      if (action.type === 'MARK_DAY' && action.dayOfWeek) {
        await markDayComplete(action.planId, action.dayOfWeek);
        ok = true;
      } else if (action.type === 'UNMARK_DAY' && action.dayOfWeek) {
        await unmarkDayComplete(action.planId, action.dayOfWeek);
        ok = true;
      } else if (action.type === 'TOGGLE_EXERCISE' && action.exerciseId) {
        await toggleExerciseComplete(action.planId, action.exerciseId);
        ok = true;
      }

      if (ok) {
        syncedCount++;
      } else {
        remainingActions.push(action);
      }
    } catch {
      remainingActions.push(action);
    }
  }

  try {
    if (remainingActions.length === 0) {
      clearPendingOfflineActions(userId);
    } else {
      localStorage.setItem(queueCacheKey(userId), JSON.stringify(remainingActions));
    }
  } catch {
    // Ignore
  }

  return { success: remainingActions.length === 0, syncedCount };
}
