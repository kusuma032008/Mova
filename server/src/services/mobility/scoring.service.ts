import logger from '../../config/logger';

export interface MobilityRouteInput {
  id: string;
  name: string;
  distanceKm: number;
  durationMinutes: number;
  estimatedCost: number;
  safetyScore: number;       // 0-100 (higher is safer)
  trafficScore: number;      // 0-100 (higher is better traffic/less congested)
  weatherRiskScore: number;  // 0-100 (higher is more risk)
  reliabilityScore: number;  // 0-100 (higher is more reliable)
  environmentalScore: number;// 0-100 (higher is more eco-friendly)
}

export interface ScoredRoute extends MobilityRouteInput {
  mobilityScore: number;     // 0-100 (higher is better overall)
  explanation: string;
}

export class MobilityScoringService {
  /**
   * Calculates a weighted score between 0 and 100 for a route based on user preferences.
   * Higher score is better.
   */
  public static scoreRoute(
    route: MobilityRouteInput,
    preference: 'fastest' | 'safest' | 'cheapest' | 'eco' | 'least_walking' | 'balanced' | 'emergency' | 'fleet'
  ): ScoredRoute {
    let durationWeight = 0.20;
    let safetyWeight = 0.20;
    let trafficWeight = 0.15;
    let weatherWeight = 0.10;
    let costWeight = 0.15;
    let reliabilityWeight = 0.10;
    let ecoWeight = 0.10;

    // Adjust weights based on user preference or role mode
    switch (preference) {
      case 'fastest':
        durationWeight = 0.45;
        trafficWeight = 0.20;
        reliabilityWeight = 0.15;
        costWeight = 0.05;
        safetyWeight = 0.05;
        weatherWeight = 0.05;
        ecoWeight = 0.05;
        break;
      case 'safest':
        safetyWeight = 0.40;
        weatherWeight = 0.20; // weather risk is highly penalizing
        reliabilityWeight = 0.20;
        durationWeight = 0.10;
        trafficWeight = 0.05;
        costWeight = 0.02;
        ecoWeight = 0.03;
        break;
      case 'cheapest':
        costWeight = 0.50;
        durationWeight = 0.10;
        ecoWeight = 0.15;
        safetyWeight = 0.10;
        trafficWeight = 0.05;
        reliabilityWeight = 0.05;
        weatherWeight = 0.05;
        break;
      case 'eco':
        ecoWeight = 0.45;
        costWeight = 0.15;
        durationWeight = 0.10;
        safetyWeight = 0.10;
        trafficWeight = 0.10;
        reliabilityWeight = 0.05;
        weatherWeight = 0.05;
        break;
      case 'least_walking':
        // Simulating least walking by prioritizing high reliability and safety
        reliabilityWeight = 0.30;
        durationWeight = 0.25;
        safetyWeight = 0.20;
        trafficWeight = 0.15;
        costWeight = 0.05;
        ecoWeight = 0.05;
        break;
      case 'emergency':
        // Emergency routing: prioritize ETA and reliability above all else
        durationWeight = 0.50;
        reliabilityWeight = 0.30;
        trafficWeight = 0.15;
        safetyWeight = 0.05; // Emergency vehicles take bypasses, safety risk is lower concern
        weatherWeight = 0.00;
        costWeight = 0.00;
        ecoWeight = 0.00;
        break;
      case 'fleet':
        // Fleet routing: distance, time, and cost
        durationWeight = 0.30;
        costWeight = 0.30;
        reliabilityWeight = 0.20;
        trafficWeight = 0.10;
        safetyWeight = 0.05;
        ecoWeight = 0.05;
        break;
      case 'balanced':
      default:
        // Balanced optimization
        break;
    }

    // Convert values to sub-scores between 0 and 100 where 100 is best
    // Duration: map 10-60 mins to 100-20 score (shorter is better)
    const durationScore = Math.max(10, Math.min(100, 100 - (route.durationMinutes - 10) * 1.6));
    
    // Cost: map $0-$50 to 100-20 score (cheaper is better)
    const costScore = Math.max(10, Math.min(100, 100 - (route.estimatedCost * 1.6)));

    // Weather risk: invert so 100 is low risk (better)
    const weatherScore = 100 - route.weatherRiskScore;

    // Calculate final weighted sum
    const rawMobilityScore = 
      (durationScore * durationWeight) +
      (route.safetyScore * safetyWeight) +
      (route.trafficScore * trafficWeight) +
      (weatherScore * weatherWeight) +
      (costScore * costWeight) +
      (route.reliabilityScore * reliabilityWeight) +
      (route.environmentalScore * ecoWeight);

    const mobilityScore = Math.round(Math.max(10, Math.min(100, rawMobilityScore)) * 100) / 100;

    // Build standard text explanations
    let explanation = '';
    if (preference === 'emergency') {
      explanation = `Route prioritizes reliability (${route.reliabilityScore}%) and ETA (${route.durationMinutes} mins) for rapid emergency transport.`;
    } else if (preference === 'fastest') {
      explanation = `Fastest route selected, saving duration at the cost of higher potential tolls or congestion risk.`;
    } else if (preference === 'safest') {
      explanation = `Safest option prioritized. Reduces driving risk, avoiding current heavy rain or high accident rates.`;
    } else {
      explanation = `Recommended route wins on ${
        route.trafficScore > 75 ? 'smooth traffic flow' : 'cost efficiency'
      } and offers a balanced reliability of ${route.reliabilityScore}%.`;
    }

    return {
      ...route,
      mobilityScore,
      explanation
    };
  }
}
