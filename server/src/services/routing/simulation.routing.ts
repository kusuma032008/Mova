import { MobilityRouteInput, ScoredRoute, MobilityScoringService } from '../mobility/scoring.service';
import logger from '../../config/logger';

export interface RouteCoordinates {
  lat: number;
  lng: number;
}

export interface SimulationRoute extends ScoredRoute {
  coordinates: RouteCoordinates[];
}

export interface SimulationConfig {
  weather?: 'sunny' | 'cloudy' | 'rain' | 'heavy rain' | 'storm';
  trafficLevel?: 'low' | 'medium' | 'high' | 'gridlock';
  roadClosures?: string[];
  accidents?: string[];
  departureHour?: number; // 0-23
}

export interface RoutingProvider {
  getRoutes(
    origin: string,
    destination: string,
    mode: string,
    preference: 'fastest' | 'safest' | 'cheapest' | 'eco' | 'least_walking' | 'balanced' | 'emergency' | 'fleet',
    config?: SimulationConfig
  ): Promise<SimulationRoute[]>;
}

export class SimulationRoutingProvider implements RoutingProvider {
  public async getRoutes(
    origin: string,
    destination: string,
    mode: string,
    preference: 'fastest' | 'safest' | 'cheapest' | 'eco' | 'least_walking' | 'balanced' | 'emergency' | 'fleet',
    config: SimulationConfig = {}
  ): Promise<SimulationRoute[]> {
    logger.info(`Calculating simulated routes from [${origin}] to [${destination}] with mode [${mode}], preference [${preference}]`);

    // Standard candidates
    const baseCandidates: { id: string; name: string; distanceKm: number; durationMinutes: number; baseCost: number; baseSafety: number; baseTraffic: number; baseReliability: number; baseEco: number; path: RouteCoordinates[] }[] = [
      {
        id: 'route_a',
        name: 'Express Highway Route A',
        distanceKm: 14.5,
        durationMinutes: 18,
        baseCost: 4.50,
        baseSafety: 85,
        baseTraffic: 90,
        baseReliability: 92,
        baseEco: 70,
        path: [
          { lat: 37.7749, lng: -122.4194 },
          { lat: 37.7760, lng: -122.4150 },
          { lat: 37.7780, lng: -122.4100 },
          { lat: 37.7820, lng: -122.4080 },
          { lat: 37.7858, lng: -122.4064 }
        ]
      },
      {
        id: 'route_b',
        name: 'Local Streets Route B',
        distanceKm: 11.2,
        durationMinutes: 24,
        baseCost: 0.00,
        baseSafety: 95,
        baseTraffic: 70,
        baseReliability: 88,
        baseEco: 85,
        path: [
          { lat: 37.7749, lng: -122.4194 },
          { lat: 37.7720, lng: -122.4180 },
          { lat: 37.7680, lng: -122.4150 },
          { lat: 37.7650, lng: -122.4120 },
          { lat: 37.7659, lng: -122.4184 }
        ]
      },
      {
        id: 'route_c',
        name: 'Alternative Scenic Parkway Route C',
        distanceKm: 16.8,
        durationMinutes: 22,
        baseCost: 1.50,
        baseSafety: 90,
        baseTraffic: 80,
        baseReliability: 85,
        baseEco: 90,
        path: [
          { lat: 37.7749, lng: -122.4194 },
          { lat: 37.7790, lng: -122.4220 },
          { lat: 37.7830, lng: -122.4200 },
          { lat: 37.7880, lng: -122.4180 },
          { lat: 37.7794, lng: -122.4104 }
        ]
      }
    ];

    // Apply simulation rules to adjust candidate stats
    const weather = config.weather || 'sunny';
    const trafficLevel = config.trafficLevel || 'medium';
    const roadClosures = config.roadClosures || [];
    const accidents = config.accidents || [];

    const routes: SimulationRoute[] = baseCandidates.map((candidate) => {
      let duration = candidate.durationMinutes;
      let safety = candidate.baseSafety;
      let traffic = candidate.baseTraffic;
      let reliability = candidate.baseReliability;
      let weatherRisk = 0;

      // Adjust based on weather
      switch (weather) {
        case 'cloudy':
          weatherRisk = 15;
          break;
        case 'rain':
          duration = duration * 1.15;
          traffic = Math.max(10, traffic - 10);
          reliability = Math.max(10, reliability - 5);
          safety = Math.max(10, safety - 5);
          weatherRisk = 35;
          break;
        case 'heavy rain':
          duration = duration * 1.30;
          traffic = Math.max(10, traffic - 25);
          reliability = Math.max(10, reliability - 15);
          safety = Math.max(10, safety - 20);
          weatherRisk = 65;
          break;
        case 'storm':
          duration = duration * 1.50;
          traffic = Math.max(10, traffic - 40);
          reliability = Math.max(10, reliability - 30);
          safety = Math.max(10, safety - 40);
          weatherRisk = 90;
          break;
        case 'sunny':
        default:
          weatherRisk = 5;
          break;
      }

      // Adjust based on traffic level
      switch (trafficLevel) {
        case 'low':
          duration = duration * 0.90;
          traffic = Math.min(100, traffic + 10);
          break;
        case 'high':
          duration = duration * 1.25;
          traffic = Math.max(10, traffic - 25);
          break;
        case 'gridlock':
          duration = duration * 1.60;
          traffic = Math.max(10, traffic - 50);
          reliability = Math.max(10, reliability - 20);
          break;
        case 'medium':
        default:
          break;
      }

      // Adjust if route matches specific accidents/road closures simulation
      // For Highway (Route A)
      if (candidate.id === 'route_a') {
        if (accidents.includes('Highway') || accidents.includes('Expressway')) {
          duration += 15;
          safety = Math.max(10, safety - 30);
          reliability = Math.max(10, reliability - 25);
        }
        if (roadClosures.includes('Highway') || roadClosures.includes('Expressway')) {
          duration += 35; // Detour penalty
          reliability = Math.max(10, reliability - 40);
        }
      }

      // For Local (Route B)
      if (candidate.id === 'route_b') {
        if (accidents.includes('Broadway') || accidents.includes('Downtown')) {
          duration += 12;
          safety = Math.max(10, safety - 20);
          reliability = Math.max(10, reliability - 15);
        }
        if (roadClosures.includes('Broadway') || roadClosures.includes('Downtown')) {
          duration += 20; // Detour penalty
          reliability = Math.max(10, reliability - 35);
        }
      }

      // Round stats
      duration = Math.round(duration * 10) / 10;
      safety = Math.round(safety);
      traffic = Math.round(traffic);
      reliability = Math.round(reliability);

      // Perform final mobility scoring
      const routeInput: MobilityRouteInput = {
        id: candidate.id,
        name: candidate.name,
        distanceKm: candidate.distanceKm,
        durationMinutes: duration,
        estimatedCost: candidate.baseCost,
        safetyScore: safety,
        trafficScore: traffic,
        weatherRiskScore: weatherRisk,
        reliabilityScore: reliability,
        environmentalScore: candidate.baseEco
      };

      const scored = MobilityScoringService.scoreRoute(routeInput, preference);

      return {
        ...scored,
        coordinates: candidate.path
      };
    });

    // Sort routes by mobility score descending (higher is better)
    return routes.sort((a, b) => b.mobilityScore - a.mobilityScore);
  }
}
