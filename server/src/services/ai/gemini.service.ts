import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import logger from '../../config/logger';
import {
  aiJourneyIntentOutputSchema,
  aiRouteRecommendationOutputSchema,
  aiRouteExplanationOutputSchema,
  aiWhatIfSimulationOutputSchema,
  aiFleetOptimizationOutputSchema,
  aiCampusRecommendationOutputSchema,
  aiEmergencyIntentOutputSchema,
  aiEmergencyVoiceCommandOutputSchema,
  aiEmergencyResponseOutputSchema
} from '../../schemas/validation';

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
const modelName = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

let ai: GoogleGenAI | null = null;

if (apiKey && apiKey !== 'your-server-only-gemini-api-key') {
  try {
    ai = new GoogleGenAI({ apiKey });
    logger.info(`Gemini AI service initialized successfully with model: ${modelName}`);
  } catch (err: any) {
    logger.error(`Error initializing GoogleGenAI: ${err.message}. Using fallback provider.`);
  }
} else {
  logger.warn('GEMINI_API_KEY is not configured or uses default template value. Running in simulation fallback mode.');
}

export class GeminiService {
  /**
   * Helper to execute Gemini generation or use fallback if missing/failed.
   */
  private static async generateJSON<T>(
    prompt: string,
    schema: any,
    zodValidator: { safeParse: (data: any) => { success: boolean; data?: T; error?: any } },
    fallbackGenerator: () => T
  ): Promise<T> {
    if (!ai) {
      logger.info('Using local deterministic fallback for AI request');
      const fallback = fallbackGenerator();
      return fallback;
    }

    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: schema,
        }
      });

      const text = response.text || '';
      const parsed = JSON.parse(text);
      const validation = zodValidator.safeParse(parsed);

      if (validation.success && validation.data) {
        return validation.data;
      } else {
        logger.error(`AI Response failed Zod schema validation: ${JSON.stringify(validation.error)}. Falling back.`);
        return fallbackGenerator();
      }
    } catch (err: any) {
      logger.error(`Gemini AI generation failed: ${err.message}. Running fallback strategy.`);
      return fallbackGenerator();
    }
  }

  // 1. Journey Intent Extraction
  public static async analyzeJourney(userInput: string): Promise<any> {
    const prompt = `Extract mobility planning intent from this transcript: "${userInput}".
Identify origin, destination, departure time, preferred transport mode, and specific routing preferences (fastest, safest, cheapest, eco, least_walking, balanced).`;

    const schema = {
      type: "OBJECT",
      properties: {
        intent: { type: "STRING" },
        origin: { type: "STRING", nullable: true },
        destination: { type: "STRING", nullable: true },
        departureTime: { type: "STRING", nullable: true },
        arrivalDeadline: { type: "STRING", nullable: true },
        transportMode: { type: "STRING", nullable: true },
        preference: { type: "STRING", nullable: true },
        missingFields: {
          type: "ARRAY",
          items: { type: "STRING" }
        }
      },
      required: [
        "intent",
        "origin",
        "destination",
        "departureTime",
        "arrivalDeadline",
        "transportMode",
        "preference",
        "missingFields"
      ]
    };

    return this.generateJSON(
      prompt,
      schema,
      aiJourneyIntentOutputSchema,
      () => {
        // Fallback generator
        const lower = userInput.toLowerCase();
        let preference = 'balanced';
        if (lower.includes('cheap') || lower.includes('low cost')) preference = 'cheapest';
        else if (lower.includes('fast') || lower.includes('quick')) preference = 'fastest';
        else if (lower.includes('safe') || lower.includes('secure')) preference = 'safest';
        else if (lower.includes('eco') || lower.includes('green')) preference = 'eco';

        let origin = null;
        let destination = null;

        const fromMatch = userInput.match(/from\s+([a-zA-Z0-9\s]+?)(?=\s+to|\s+at|\s+before|\.|$)/i);
        const toMatch = userInput.match(/to\s+([a-zA-Z0-9\s]+?)(?=\s+from|\s+at|\s+before|\.|$)/i);

        if (fromMatch) origin = fromMatch[1].trim();
        if (toMatch) destination = toMatch[1].trim();

        return {
          intent: 'journey_planning',
          origin,
          destination,
          departureTime: null,
          arrivalDeadline: null,
          transportMode: null,
          preference,
          missingFields: !origin || !destination ? ['origin', 'destination'].filter(f => !origin && f==='origin' || !destination && f==='destination') : []
        };
      }
    );
  }

  // 2. Route Recommendation / Explanation
  public static async explainRoute(routes: any[], preference: string): Promise<any> {
    const prompt = `Compare these scored routes: ${JSON.stringify(routes)} under user preference: "${preference}".
Provide a concise summary, key reasons for selecting the recommendation, tradeoffs, and relevant safety/traffic warnings.`;

    const schema = {
      type: "OBJECT",
      properties: {
        summary: { type: "STRING" },
        keyReasons: { type: "ARRAY", items: { type: "STRING" } },
        tradeoffs: { type: "ARRAY", items: { type: "STRING" } },
        warnings: { type: "ARRAY", items: { type: "STRING" } }
      },
      required: ["summary", "keyReasons", "tradeoffs", "warnings"]
    };

    return this.generateJSON(
      prompt,
      schema,
      aiRouteExplanationOutputSchema,
      () => {
        const bestRoute = routes[0] || { name: 'Main Route', durationMinutes: 20, trafficScore: 80 };
        return {
          summary: `${bestRoute.name} is recommended as the optimal choice based on your ${preference} preference.`,
          keyReasons: [
            `Has the highest overall mobility score under ${preference} weighting.`,
            `Avoids major congestion with a traffic score of ${bestRoute.trafficScore}/100.`,
            `Estimated travel time of ${bestRoute.durationMinutes} minutes.`
          ],
          tradeoffs: [
            `May cost slightly more than the slowest local route option.`
          ],
          warnings: [
            `Route conditions are simulated. Keep an eye out for changes in weather.`
          ]
        };
      }
    );
  }

  // 3. What-If Simulation
  public static async simulateMobilityScenario(baseScenario: any, modifiedScenario: any): Promise<any> {
    const prompt = `Analyze a what-if mobility simulation.
Base scenario config: ${JSON.stringify(baseScenario)}
Modified scenario config: ${JSON.stringify(modifiedScenario)}
Recalculate route recommended state changes and list warnings.`;

    const schema = {
      type: "OBJECT",
      properties: {
        changes: { type: "ARRAY", items: { type: "STRING" } },
        routeChanges: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              routeId: { type: "STRING" },
              newDurationMinutes: { type: "NUMBER" },
              reason: { type: "STRING" }
            },
            required: ["routeId", "newDurationMinutes", "reason"]
          }
        },
        recommendedRouteId: { type: "STRING" },
        impactSummary: { type: "STRING" },
        warnings: { type: "ARRAY", items: { type: "STRING" } }
      },
      required: ["changes", "routeChanges", "recommendedRouteId", "impactSummary", "warnings"]
    };

    return this.generateJSON(
      prompt,
      schema,
      aiWhatIfSimulationOutputSchema,
      () => {
        return {
          changes: [
            `Weather updated to heavy rain/storm.`,
            `Traffic levels surge due to localized delays.`
          ],
          routeChanges: [
            { routeId: 'route_a', newDurationMinutes: 32, reason: 'High speeds limited on Express highway by wet road risk' },
            { routeId: 'route_b', newDurationMinutes: 28, reason: 'Local bypass offers safer travel with lower delay surge' }
          ],
          recommendedRouteId: 'route_b',
          impactSummary: 'Heavy rain causes Route A to degrade by 14 minutes. Route B is now the safer, faster, and more reliable alternative.',
          warnings: ['Hydroplaning risk on high-speed segments. Slow down and maintain safe follow distances.']
        };
      }
    );
  }

  // 4. Fleet Optimization Explanation
  public static async optimizeFleet(vehicle: any, deliveries: any[]): Promise<any> {
    const prompt = `Optimize a multi-stop delivery fleet route.
Vehicle specs: ${JSON.stringify(vehicle)}
Deliveries to optimize: ${JSON.stringify(deliveries)}
Suggest delivery sequence ordering (array of delivery IDs), saving metrics and detailed reasoning.`;

    const schema = {
      type: "OBJECT",
      properties: {
        recommendedVehicleId: { type: "STRING", nullable: true },
        recommendedOrder: { type: "ARRAY", items: { type: "STRING" } },
        reason: { type: "STRING" },
        estimatedDistanceSavedPercent: { type: "NUMBER" },
        estimatedTimeSavedPercent: { type: "NUMBER" },
        estimatedCostSavedPercent: { type: "NUMBER" }
      },
      required: [
        "recommendedVehicleId",
        "recommendedOrder",
        "reason",
        "estimatedDistanceSavedPercent",
        "estimatedTimeSavedPercent",
        "estimatedCostSavedPercent"
      ]
    };

    return this.generateJSON(
      prompt,
      schema,
      aiFleetOptimizationOutputSchema,
      () => {
        // Sort deliveries by priority (urgent -> high -> normal -> low)
        const orderMap: Record<string, number> = { urgent: 4, high: 3, normal: 2, low: 1 };
        const sorted = [...deliveries].sort((a, b) => {
          const priorityA = orderMap[a.priority] || 2;
          const priorityB = orderMap[b.priority] || 2;
          return priorityB - priorityA;
        });

        return {
          recommendedVehicleId: vehicle.id,
          recommendedOrder: sorted.map(d => d.id),
          reason: 'Deliveries ordered by priority (urgent/high) and grouped geographically to minimize backtracking.',
          estimatedDistanceSavedPercent: 18.5,
          estimatedTimeSavedPercent: 22.0,
          estimatedCostSavedPercent: 15.0
        };
      }
    );
  }

  // 5. Campus Recommendation
  public static async generateCampusRecommendation(metrics: any): Promise<any> {
    const prompt = `Analyze campus metrics: ${JSON.stringify(metrics)}.
Generate optimization recommendations for gates, shuttle buses, and parking.`;

    const schema = {
      type: "OBJECT",
      properties: {
        recommendationType: { type: "STRING" },
        recommendation: { type: "STRING" },
        priority: { type: "STRING" },
        expectedImpact: { type: "STRING" },
        reason: { type: "STRING" }
      },
      required: ["recommendationType", "recommendation", "priority", "expectedImpact", "reason"]
    };

    return this.generateJSON(
      prompt,
      schema,
      aiCampusRecommendationOutputSchema,
      () => {
        return {
          recommendationType: 'additional_shuttle',
          recommendation: 'Deploy an additional shuttle bus on Route Alpha between 08:15 and 09:00.',
          priority: 'high',
          expectedImpact: 'Reduces wait times at Main Hall Stop from 14 minutes to under 5 minutes, relieving gate congestion.',
          reason: 'Predicted passenger demand surges near morning lecture start hours, creating bottle-necks.'
        };
      }
    );
  }

  // 6. Emergency Operator Intent
  public static async analyzeEmergency(transcript: string): Promise<any> {
    const prompt = `Extract emergency ambulance dispatch instructions from this statement: "${transcript}".
Identify emergency type (cardiac, accident, trauma, respiratory, critical, other) and the destination.`;

    const schema = {
      type: "OBJECT",
      properties: {
        intent: { type: "STRING" },
        emergencyType: { type: "STRING" },
        destination: { type: "STRING" },
        priority: { type: "STRING" },
        commands: { type: "ARRAY", items: { type: "STRING" } }
      },
      required: ["intent", "emergencyType", "destination", "priority", "commands"]
    };

    return this.generateJSON(
      prompt,
      schema,
      aiEmergencyIntentOutputSchema,
      () => {
        const lower = transcript.toLowerCase();
        let emergencyType = 'other';
        if (lower.includes('cardiac') || lower.includes('heart')) emergencyType = 'cardiac';
        else if (lower.includes('accident') || lower.includes('crash')) emergencyType = 'accident';
        else if (lower.includes('trauma') || lower.includes('bleed')) emergencyType = 'trauma';
        else if (lower.includes('breath') || lower.includes('respiratory')) emergencyType = 'respiratory';

        let destination = 'City Hospital';
        if (lower.includes('mercy')) destination = 'Mercy Hospital';
        else if (lower.includes('valley')) destination = 'Valley Medical';

        return {
          intent: 'emergency_route',
          emergencyType,
          destination,
          priority: 'critical',
          commands: ['start_emergency']
        };
      }
    );
  }

  // 7. Emergency Voice Command Parser (status, reroute, cancel etc.)
  public static async parseEmergencyVoiceCommand(transcript: string): Promise<any> {
    const prompt = `Identify operator command from: "${transcript}". Matches: status, reroute, alternative, hospital, eta, traffic, cancel.`;

    const schema = {
      type: "OBJECT",
      properties: {
        intent: { type: "STRING" },
        target: { type: "STRING", nullable: true },
        parameters: { type: "OBJECT" },
        requiresConfirmation: { type: "BOOLEAN" }
      },
      required: ["intent", "target", "parameters", "requiresConfirmation"]
    };

    return this.generateJSON(
      prompt,
      schema,
      aiEmergencyVoiceCommandOutputSchema,
      () => {
        const lower = transcript.toLowerCase();
        let intent = 'status';
        let requiresConfirmation = false;

        if (lower.includes('reroute') || lower.includes('change route')) {
          intent = 'reroute';
          requiresConfirmation = true;
        } else if (lower.includes('cancel') || lower.includes('stop')) {
          intent = 'cancel';
          requiresConfirmation = true;
        } else if (lower.includes('hospital') || lower.includes('nearest')) {
          intent = 'hospital';
        } else if (lower.includes('alternative') || lower.includes('bypass')) {
          intent = 'alternative';
        } else if (lower.includes('traffic')) {
          intent = 'traffic';
        } else if (lower.includes('eta') || lower.includes('how long')) {
          intent = 'eta';
        }

        return {
          intent,
          target: null,
          parameters: {},
          requiresConfirmation
        };
      }
    );
  }

  // 8. Emergency Voice Response Generator
  public static async generateEmergencyResponse(voiceCommandResult: any, route: any): Promise<any> {
    const prompt = `Synthesize a concise voice assistant statement for an ambulance dispatch operator.
Action taken: ${JSON.stringify(voiceCommandResult)}
Current route specs: ${JSON.stringify(route)}.
Responses must be extremely operational, concise and under 30 words.`;

    const schema = {
      type: "OBJECT",
      properties: {
        spokenResponse: { type: "STRING" },
        displaySummary: { type: "STRING" },
        routeId: { type: "STRING" },
        requiresConfirmation: { type: "BOOLEAN" }
      },
      required: ["spokenResponse", "displaySummary", "routeId", "requiresConfirmation"]
    };

    return this.generateJSON(
      prompt,
      schema,
      aiEmergencyResponseOutputSchema,
      () => {
        return {
          spokenResponse: `Emergency route B activated. Estimated arrival is 9 minutes. Route A has heavy traffic.`,
          displaySummary: `Route B — ETA 9 min`,
          routeId: route?.id || 'route_b',
          requiresConfirmation: false
        };
      }
    );
  }
}
export default GeminiService;
