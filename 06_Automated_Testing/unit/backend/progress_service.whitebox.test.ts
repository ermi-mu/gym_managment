import { describe, it, expect } from 'vitest';
import {
  getUnlockedMilestones,
  computeBmi,
  getBmiCategory,
  determineProgressColorStatus,
  computeProgressPercent,
} from '../../../backend/src/modules/member-profile/progress.service';

describe('White-Box Tests: progress.service pure calculations (TC-018)', () => {
  describe('getUnlockedMilestones (all 7 threshold branches)', () => {
    it('returns empty array when progress <= 0', () => {
      expect(getUnlockedMilestones(0)).toEqual([]);
      expect(getUnlockedMilestones(-5)).toEqual([]);
    });

    it('unlocks progressively across exact boundary thresholds', () => {
      expect(getUnlockedMilestones(0.01)).toEqual([10]);
      expect(getUnlockedMilestones(10)).toEqual([10]);
      expect(getUnlockedMilestones(10.01)).toEqual([10, 25]);
      expect(getUnlockedMilestones(25)).toEqual([10, 25]);
      expect(getUnlockedMilestones(25.01)).toEqual([10, 25, 49]);
      expect(getUnlockedMilestones(50)).toEqual([10, 25, 49, 50]);
      expect(getUnlockedMilestones(50.01)).toEqual([10, 25, 49, 50, 75]);
      expect(getUnlockedMilestones(75.01)).toEqual([10, 25, 49, 50, 75, 99]);
      expect(getUnlockedMilestones(99.99)).toEqual([10, 25, 49, 50, 75, 99]);
      expect(getUnlockedMilestones(100)).toEqual([10, 25, 49, 50, 75, 99, 100]);
    });
  });

  describe('computeProgressPercent', () => {
    it('returns null when start or target is null', () => {
      expect(computeProgressPercent(null, 70, 75)).toBeNull();
      expect(computeProgressPercent(80, null, 75)).toBeNull();
    });

    it('returns 0 when current is null', () => {
      expect(computeProgressPercent(80, 70, null)).toBe(0);
    });

    it('handles start === target edge case', () => {
      expect(computeProgressPercent(70, 70, 70)).toBe(100);
      expect(computeProgressPercent(70, 70, 72)).toBe(0);
    });

    it('computes weight-loss & weight-gain progress and clamps to 0..100', () => {
      expect(computeProgressPercent(80, 70, 75)).toBe(50);
      expect(computeProgressPercent(60, 70, 65)).toBe(50);
      expect(computeProgressPercent(80, 70, 85)).toBe(0); // gained instead of losing -> clamp 0
      expect(computeProgressPercent(80, 70, 68)).toBe(100); // exceeded goal -> clamp 100
    });
  });

  describe('BMI & progress color status', () => {
    it('computes BMI with rounding and guards invalid inputs', () => {
      expect(computeBmi(null, 70)).toBeNull();
      expect(computeBmi(1.75, null)).toBeNull();
      expect(computeBmi(0, 70)).toBeNull();
      expect(computeBmi(1.75, -10)).toBeNull();
      expect(computeBmi(1.8, 75)).toBe(23.1);
    });

    it('categorizes BMI across boundaries', () => {
      expect(getBmiCategory(null)).toBeNull();
      expect(getBmiCategory(18.4)).toBe('underweight');
      expect(getBmiCategory(18.5)).toBe('healthy');
      expect(getBmiCategory(24.9)).toBe('healthy');
      expect(getBmiCategory(25.0)).toBe('overweight');
    });

    it('determines color status (green/yellow/red)', () => {
      expect(determineProgressColorStatus('healthy', 0)).toBe('green');
      expect(determineProgressColorStatus('overweight', 25)).toBe('yellow');
      expect(determineProgressColorStatus('overweight', 0)).toBe('red');
      expect(determineProgressColorStatus(null, null)).toBe('red');
    });
  });
});
