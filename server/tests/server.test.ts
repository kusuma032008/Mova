import { describe, it, expect } from 'vitest';
import { MobilityScoringService, MobilityRouteInput } from '../src/services/mobility/scoring.service';
import { journeyAnalyzeSchema } from '../src/schemas/validation';

describe('Mobility Scoring Logic Tests', () => {
  const dummyRoute: MobilityRouteInput = {
    id: 'test_route',
    name: 'Test Expressway',
    distanceKm: 10.0,
    durationMinutes: 15,
    estimatedCost: 3.0,
    safetyScore: 90,
    trafficScore: 80,
    weatherRiskScore: 10,
    reliabilityScore: 95,
    environmentalScore: 85
  };

  it('correctly scores routes under "fastest" weighting preference', () => {
    const scored = MobilityScoringService.scoreRoute(dummyRoute, 'fastest');
    expect(scored.mobilityScore).toBeGreaterThanOrEqual(10);
    expect(scored.mobilityScore).toBeLessThanOrEqual(100);
    expect(scored.explanation).toContain('Fastest route selected');
  });

  it('correctly scores routes under "safest" weighting preference', () => {
    const scored = MobilityScoringService.scoreRoute(dummyRoute, 'safest');
    expect(scored.mobilityScore).toBeGreaterThanOrEqual(10);
    expect(scored.mobilityScore).toBeLessThanOrEqual(100);
    expect(scored.explanation).toContain('Safest option prioritized');
  });

  it('correctly scores routes under "cheapest" weighting preference', () => {
    const scored = MobilityScoringService.scoreRoute(dummyRoute, 'cheapest');
    expect(scored.mobilityScore).toBeGreaterThanOrEqual(10);
    expect(scored.mobilityScore).toBeLessThanOrEqual(100);
  });
});

describe('Zod Schema Validation Tests', () => {
  it('passes a fully compliant journey analyze request', () => {
    const validData = {
      origin: 'College Hub',
      destination: 'Railway Station',
      transportMode: 'car',
      preference: 'fastest'
    };
    
    const parsed = journeyAnalyzeSchema.safeParse(validData);
    expect(parsed.success).toBe(true);
  });

  it('rejects journey analyze request if origin is missing', () => {
    const invalidData = {
      destination: 'Railway Station',
      transportMode: 'car',
      preference: 'fastest'
    };
    
    const parsed = journeyAnalyzeSchema.safeParse(invalidData);
    expect(parsed.success).toBe(false);
  });

  it('rejects journey analyze request with impossible enum types', () => {
    const invalidData = {
      origin: 'College Hub',
      destination: 'Railway Station',
      transportMode: 'teleportation',
      preference: 'fastest'
    };
    
    const parsed = journeyAnalyzeSchema.safeParse(invalidData);
    expect(parsed.success).toBe(false);
  });
});
