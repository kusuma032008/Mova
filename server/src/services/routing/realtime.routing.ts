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
  departureHour?: number;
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

export class RealtimeRoutingProvider implements RoutingProvider {
  public async geocode(address: string): Promise<RouteCoordinates> {
    const trimmed = address.trim();
    
    // Check if coordinates format already: "lat, lng"
    const coordRegex = /^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/;
    const match = trimmed.match(coordRegex);
    if (match) {
      return { lat: parseFloat(match[1]), lng: parseFloat(match[2]) };
    }

    // Common mock target translations
    const lower = trimmed.toLowerCase();
    if (lower === 'college' || lower === 'origin' || lower === 'your vehicle') {
      return { lat: 37.7749, lng: -122.4194 }; // SF Center
    }
    if (lower === 'railway station' || lower === 'destination' || lower === 'parking hub') {
      return { lat: 37.7858, lng: -122.4064 }; // SF North
    }

    try {
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(trimmed)}&format=json&limit=1`;
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'MovaAICopilot/1.0'
        }
      });
      const data = (await response.json()) as any;
      if (Array.isArray(data) && data.length > 0) {
        const result = { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
        logger.info(`Geocoded [${trimmed}] to [${result.lat}, ${result.lng}]`);
        return result;
      }
    } catch (err: any) {
      logger.error(`Nominatim geocoding failed for [${trimmed}]: ${err.message}`);
    }

    // Default fallback
    return { lat: 37.7749, lng: -122.4194 };
  }

  public async getMultiWaypointRoute(
    waypoints: RouteCoordinates[]
  ): Promise<{ coordinates: RouteCoordinates[], distanceKm: number, durationMinutes: number }> {
    if (waypoints.length < 2) {
      return { coordinates: waypoints, distanceKm: 0, durationMinutes: 0 };
    }
    try {
      const coordsString = waypoints.map(w => `${w.lng},${w.lat}`).join(';');
      const url = `http://router.project-osrm.org/route/v1/driving/${coordsString}?overview=full&geometries=geojson`;
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'MovaAICopilot/1.0'
        }
      });
      const data = (await response.json()) as any;
      if (data && data.code === 'Ok' && Array.isArray(data.routes) && data.routes.length > 0) {
        const route = data.routes[0];
        const coords = route.geometry.coordinates.map((c: any) => ({
          lat: c[1],
          lng: c[0]
        }));
        return {
          coordinates: coords,
          distanceKm: route.distance / 1000,
          durationMinutes: route.duration / 60
        };
      }
    } catch (err: any) {
      logger.error(`OSRM multiwaypoint route failed: ${err.message}`);
    }
    return { coordinates: waypoints, distanceKm: 2.5, durationMinutes: 10 };
  }

  public async getRoutes(
    origin: string,
    destination: string,
    mode: string,
    preference: 'fastest' | 'safest' | 'cheapest' | 'eco' | 'least_walking' | 'balanced' | 'emergency' | 'fleet',
    config: SimulationConfig = {}
  ): Promise<SimulationRoute[]> {
    logger.info(`Getting real-time routes from [${origin}] to [${destination}] with mode [${mode}], preference [${preference}]`);

    // 1. Resolve coordinates for both addresses
    const start = await this.geocode(origin);
    const end = await this.geocode(destination);

    try {
      // 2. Fetch driving routes and alternative options from OSRM
      const osrmUrl = `http://router.project-osrm.org/route/v1/driving/${start.lng},${start.lat};${end.lng},${end.lat}?overview=full&geometries=geojson&alternatives=true`;
      
      const response = await fetch(osrmUrl, {
        headers: {
          'User-Agent': 'MovaAICopilot/1.0'
        }
      });
      
      const data = (await response.json()) as any;

      if (data && data.code === 'Ok' && Array.isArray(data.routes) && data.routes.length > 0) {
        const routes: SimulationRoute[] = data.routes.map((route: any, index: number) => {
          const distanceKm = route.distance / 1000;
          const rawDurationMinutes = route.duration / 60;

          // Apply traffic adjustments from config parameters if they exist
          let duration = rawDurationMinutes;
          const trafficLevel = config.trafficLevel || 'medium';
          if (trafficLevel === 'low') duration *= 0.90;
          if (trafficLevel === 'high') duration *= 1.25;
          if (trafficLevel === 'gridlock') duration *= 1.60;

          // Estimate traffic score based on average speed (distance / duration)
          const averageSpeedKmh = distanceKm / (duration / 60);
          let trafficScore = 80;
          if (averageSpeedKmh < 15) {
            trafficScore = 30; // Gridlock
          } else if (averageSpeedKmh < 30) {
            trafficScore = 55; // Slow moving
          } else if (averageSpeedKmh > 50) {
            trafficScore = 95; // Free flow
          }

          // Estimate safety score (longer routes have slightly more exposure risk, storm drops safety)
          const weather = config.weather || 'sunny';
          let weatherRisk = 5;
          let safetyScore = Math.max(20, 95 - distanceKm * 0.4);

          if (weather === 'rain') {
            weatherRisk = 35;
            safetyScore -= 10;
          } else if (weather === 'heavy rain') {
            weatherRisk = 65;
            safetyScore -= 20;
          } else if (weather === 'storm') {
            weatherRisk = 90;
            safetyScore -= 45;
          }

          // Estimate costs (tolls + distance base)
          let baseCost = distanceKm * 0.35;
          if (preference === 'cheapest') {
            baseCost *= 0.85; // Avoid high-cost lanes
          } else {
            baseCost += (index > 0 ? 1.50 : 0.00); // Simulate express toll options
          }

          // Reliability score based on traffic stability
          const reliabilityScore = Math.max(10, 90 - (trafficLevel === 'gridlock' ? 30 : 0) - (weather === 'storm' ? 25 : 0));

          // Environmental score based on mode
          let ecoScore = 75;
          if (mode === 'electric' || mode === 'bicycle' || mode === 'walking') {
            ecoScore = 98;
          } else if (mode === 'transit') {
            ecoScore = 88;
          } else if (mode === 'car' && index === 0) {
            ecoScore = 65; // Highway route has more emissions
          }

          const routeInput: MobilityRouteInput = {
            id: `realtime_route_${index + 1}`,
            name: index === 0 ? `Primary Route (${mode})` : `Alternative Route Option ${index}`,
            distanceKm: Math.round(distanceKm * 10) / 10,
            durationMinutes: Math.round(duration * 10) / 10,
            estimatedCost: Math.round(baseCost * 100) / 100,
            safetyScore: Math.round(safetyScore),
            trafficScore: Math.round(trafficScore),
            weatherRiskScore: weatherRisk,
            reliabilityScore: Math.round(reliabilityScore),
            environmentalScore: ecoScore
          };

          const scored = MobilityScoringService.scoreRoute(routeInput, preference);

          // Map GeoJSON coordinates [longitude, latitude] to Leaflet RouteCoordinates {lat, lng}
          const leafletCoords: RouteCoordinates[] = route.geometry.coordinates.map((coord: any) => ({
            lat: coord[1],
            lng: coord[0]
          }));

          return {
            ...scored,
            coordinates: leafletCoords
          };
        });

        // Sort by mobility score descending
        return routes.sort((a, b) => b.mobilityScore - a.mobilityScore);
      }
    } catch (err: any) {
      logger.error(`OSRM routing calculations failed: ${err.message}`);
    }

    // Standard fallback route if OSRM endpoint is down
    const defaultCoords = [start, end];
    const defaultInput: MobilityRouteInput = {
      id: 'fallback_route',
      name: 'Default Direct Route',
      distanceKm: 2.5,
      durationMinutes: 10,
      estimatedCost: 1.50,
      safetyScore: 90,
      trafficScore: 80,
      weatherRiskScore: 5,
      reliabilityScore: 85,
      environmentalScore: 75
    };
    
    const scored = MobilityScoringService.scoreRoute(defaultInput, preference);
    return [{
      ...scored,
      coordinates: defaultCoords
    }];
  }
}
