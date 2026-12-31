import { pool } from '../../config/database';
import { RowDataPacket } from 'mysql2';

// ─────────────────────────────────────────────
// Member progress tracking — target-weight goal, computed progress %, and
// one-time milestone bookkeeping on member_profiles. Progress is recomputed
// server-side whenever the target changes or a new body-composition row lands,
// so the stored progress_percent is the single source of truth for the
// dashboard bar and milestone notifications.
// ─────────────────────────────────────────────

export const MILESTONES = [10, 25, 49, 50, 75, 99, 100] as const;

export function getUnlockedMilestones(progress: number): number[] {
  const unlocked: number[] = [];
  if (progress > 0) unlocked.push(10);
  if (progress > 10) unlocked.push(25);
  if (progress > 25) unlocked.push(49);
  if (progress >= 50) unlocked.push(50);
  if (progress > 50) unlocked.push(75);
  if (progress > 75) unlocked.push(99);
  if (progress >= 100) unlocked.push(100);
  return unlocked;
}

export interface ProgressStatus {
  targetWeightKg: number | null;
  startWeightKg: number | null;
  currentWeightKg: number | null;
  progressPercent: number | null;
  milestonesShown: number[];
  celebrationShownAt: string | null;
  currentBmi: number | null;
  bmiCategory: 'underweight' | 'healthy' | 'overweight' | null;
  progressColorStatus: 'green' | 'yellow' | 'red';
}

function toNum(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function computeBmi(heightM: number | null, weightKg: number | null): number | null {
  if (heightM === null || weightKg === null || heightM <= 0 || weightKg <= 0) return null;
  const bmi = weightKg / (heightM * heightM);
  if (!Number.isFinite(bmi)) return null;
  return Math.round(bmi * 10) / 10;
}

export function getBmiCategory(bmi: number | null): 'underweight' | 'healthy' | 'overweight' | null {
  if (bmi === null) return null;
  if (bmi < 18.5) return 'underweight';
  if (bmi <= 24.9) return 'healthy';
  return 'overweight';
}

export function determineProgressColorStatus(
  bmiCategory: 'underweight' | 'healthy' | 'overweight' | null,
  progressPercent: number | null
): 'green' | 'yellow' | 'red' {
  if (bmiCategory === 'healthy') return 'green';
  if (progressPercent !== null && progressPercent > 0) {
    return 'yellow';
  }
  return 'red';
}

function toMilestoneArray(value: unknown): number[] {
  // JSON column arrives parsed as an array from mysql2; legacy/NULL → [].
  if (Array.isArray(value)) return value.map(Number).filter(Number.isFinite);
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.map(Number).filter(Number.isFinite) : [];
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * progress = (start − current) / (start − target), clamped to 0–100.
 * The sign flips naturally for gain goals (target > start). When start equals
 * target the journey has no distance: treat it as complete once the current
 * weight has reached the target from either side, else 0.
 */
export function computeProgressPercent(
  start: number | null,
  target: number | null,
  current: number | null
): number | null {
  if (start === null || target === null) return null;
  if (current === null) return 0;
  if (start === target) return current === target ? 100 : 0;
  const raw = ((start - current) / (start - target)) * 100;
  const clamped = Math.min(100, Math.max(0, raw));
  return Math.round(clamped * 100) / 100;
}

/** The member's latest recorded weight (newest body-composition row with one). */
export async function getLatestWeightKg(memberId: number): Promise<number | null> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT weight_kg AS weightKg
       FROM body_composition_records
      WHERE member_id = ? AND weight_kg IS NOT NULL
      ORDER BY record_date DESC, id DESC
      LIMIT 1`,
    [memberId]
  );
  return toNum(rows[0]?.weightKg);
}

/** Latest recorded height — used so weight-only updates still get a BMI. */
export async function getLatestHeightM(memberId: number): Promise<number | null> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT height_m AS heightM
       FROM body_composition_records
      WHERE member_id = ? AND height_m IS NOT NULL
      ORDER BY record_date DESC, id DESC
      LIMIT 1`,
    [memberId]
  );
  return toNum(rows[0]?.heightM);
}

async function readProgressRow(memberId: number): Promise<RowDataPacket | undefined> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT target_weight_kg AS targetWeightKg,
            start_weight_kg AS startWeightKg,
            progress_percent AS progressPercent,
            milestones_shown AS milestonesShown,
            DATE_FORMAT(celebration_shown_at, '%Y-%m-%dT%H:%i:%sZ') AS celebrationShownAt
       FROM member_profiles
      WHERE member_id = ?
      LIMIT 1`,
    [memberId]
  );
  return rows[0];
}

/**
 * Recomputes and stores progress_percent from the member's latest weight and
 * their goal columns. Safe to call after any body-composition insert (member-
 * or staff-recorded) or target change. Returns the fresh status.
 */
export async function recalcMemberProgress(memberId: number): Promise<ProgressStatus> {
  const row = await readProgressRow(memberId);
  const currentWeightKg = await getLatestWeightKg(memberId);
  const currentHeightM = await getLatestHeightM(memberId);

  const targetWeightKg = toNum(row?.targetWeightKg);
  let startWeightKg = toNum(row?.startWeightKg);

  if (startWeightKg === null && currentWeightKg !== null) {
    startWeightKg = currentWeightKg;
    await pool.execute(
      `UPDATE member_profiles SET start_weight_kg = ? WHERE member_id = ?`,
      [startWeightKg, memberId]
    );
  }

  const progressPercent = computeProgressPercent(
    startWeightKg,
    targetWeightKg,
    currentWeightKg
  );

  await pool.execute(
    `UPDATE member_profiles SET progress_percent = ? WHERE member_id = ?`,
    [progressPercent, memberId]
  );

  const currentBmi = computeBmi(currentHeightM, currentWeightKg);
  const bmiCategory = getBmiCategory(currentBmi);
  const progressColorStatus = determineProgressColorStatus(bmiCategory, progressPercent);

  return {
    targetWeightKg,
    startWeightKg,
    currentWeightKg,
    progressPercent,
    milestonesShown: toMilestoneArray(row?.milestonesShown),
    celebrationShownAt: (row?.celebrationShownAt as string | null) ?? null,
    currentBmi,
    bmiCategory,
    progressColorStatus,
  };
}

/**
 * Sets (or changes) the member's target weight. First goal snapshots the
 * current weight as the journey's starting point; later changes KEEP the start
 * and just recompute against the new target. Every change wipes the shown-
 * milestone set and the celebration flag so milestones re-fire against the
 * recalculated percentage — confirmed product behavior.
 */
export async function setTargetWeight(
  memberId: number,
  targetWeightKg: number
): Promise<ProgressStatus> {
  const currentWeightKg = await getLatestWeightKg(memberId);

  // Whenever a member changes their Target Weight, immediately restart the progress track bar from zero.
  // We do this by setting startWeightKg equal to currentWeightKg.
  const startWeightKg = currentWeightKg;
  const progressPercent = 0;
  const crossedMilestones: number[] = [];

  await pool.execute(
    `UPDATE member_profiles
        SET target_weight_kg = ?,
            start_weight_kg = ?,
            progress_percent = ?,
            milestones_shown = ?,
            celebration_shown_at = NULL
      WHERE member_id = ?`,
    [
      targetWeightKg,
      startWeightKg,
      progressPercent,
      JSON.stringify(crossedMilestones),
      memberId,
    ]
  );

  const currentHeightM = await getLatestHeightM(memberId);
  const currentBmi = computeBmi(currentHeightM, currentWeightKg);
  const bmiCategory = getBmiCategory(currentBmi);
  const progressColorStatus = determineProgressColorStatus(bmiCategory, progressPercent);

  return {
    targetWeightKg,
    startWeightKg,
    currentWeightKg,
    progressPercent,
    milestonesShown: crossedMilestones,
    celebrationShownAt: null,
    currentBmi,
    bmiCategory,
    progressColorStatus,
  };
}

/**
 * MEMBER-facing: returns milestone thresholds newly crossed by the stored
 * progress (ones not yet in milestones_shown) and marks them shown atomically,
 * so each fires exactly once per goal. 100 also stamps celebration_shown_at —
 * the one-time full-screen celebration.
 */
export async function collectNewMilestones(memberId: number): Promise<number[]> {
  const row = await readProgressRow(memberId);
  const progress = toNum(row?.progressPercent);
  if (progress === null || toNum(row?.targetWeightKg) === null) return [];

  const shown = toMilestoneArray(row?.milestonesShown);

  // Get all milestones unlocked at the current progress level
  const unlocked = getUnlockedMilestones(progress);

  // Find which of these unlocked milestones have not been shown yet
  const crossed = unlocked.filter((m) => !shown.includes(m));
  if (crossed.length === 0) return [];

  // Don't re-celebrate 100 if it was already celebrated for this goal.
  const newMilestones = crossed.filter(
    (m) => m !== 100 || row?.celebrationShownAt == null
  );
  if (newMilestones.length === 0) return [];

  const nextShown = [...shown, ...newMilestones].sort((a, b) => a - b);
  await pool.execute(
    `UPDATE member_profiles
        SET milestones_shown = ?
      WHERE member_id = ?`,
    [JSON.stringify(nextShown), memberId]
  );

  const highestMilestone = Math.max(...newMilestones);
  return [highestMilestone];
}

/** Stampa/marks celebration_shown_at = NOW() so celebration modal won't re-fire until target weight is changed */
export async function dismissCelebration(memberId: number): Promise<void> {
  await pool.execute(
    `UPDATE member_profiles SET celebration_shown_at = NOW() WHERE member_id = ?`,
    [memberId]
  );
}
