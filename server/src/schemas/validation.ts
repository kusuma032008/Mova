import { z } from 'zod';

// =========================================================================
// SHARED VALIDATION FIELD SCHEMAS
// =========================================================================
export const uuidSchema = z.string().uuid({ message: 'Invalid UUID format' });

export const coordinateSchema = z.number().refine(
  (val) => val >= -180 && val <= 180,
  { message: 'Invalid coordinate value. Latitude must be [-90, 90], Longitude [-180, 180]' }
);

export const latitudeSchema = z.number().refine(
  (val) => val >= -90 && val <= 90,
  { message: 'Latitude must be between -90 and 90' }
);

export const longitudeSchema = z.number().refine(
  (val) => val >= -180 && val <= 180,
  { message: 'Longitude must be between -180 and 180' }
);

export const positiveNumberSchema = z.number().nonnegative({ message: 'Value cannot be negative' });

export const nameSchema = z.string().min(1, 'Name is required').max(100, 'Name is too long');
export const textSchema = z.string().max(1000, 'Text is too long');

// =========================================================================
// JOURNEY SCHEMAS
// =========================================================================
export const transportModeEnum = z.enum([
  'walking',
  'bicycle',
  'motorcycle',
  'car',
  'bus',
  'metro',
  'multimodal'
]);

export const preferenceTypeEnum = z.enum([
  'fastest',
  'safest',
  'cheapest',
  'eco',
  'least_walking',
  'balanced'
]);

export const journeyAnalyzeSchema = z.object({
  origin: z.string().min(1, 'Origin is required').max(200),
  destination: z.string().min(1, 'Destination is required').max(200),
  departureTime: z.string().datetime().optional().nullable(),
  arrivalDeadline: z.string().datetime().optional().nullable(),
  transportMode: transportModeEnum,
  preference: preferenceTypeEnum.default('balanced')
});

export const journeyCreateSchema = journeyAnalyzeSchema.extend({
  originLat: latitudeSchema.optional(),
  originLng: longitudeSchema.optional(),
  destinationLat: latitudeSchema.optional(),
  destinationLng: longitudeSchema.optional(),
  selectedRoute: z.any().optional()
});

// =========================================================================
// PARKING SCHEMAS
// =========================================================================
export const parkingCreateSchema = z.object({
  parkingName: nameSchema,
  location: z.object({
    lat: latitudeSchema,
    lng: longitudeSchema
  }),
  capacity: z.number().int().nonnegative(),
  currentOccupancy: z.number().int().nonnegative(),
  price: positiveNumberSchema.default(0),
  openingTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  closingTime: z.string().regex(/^\d{2}:\d{2}$/).optional()
}).refine(
  (data) => data.currentOccupancy <= data.capacity,
  {
    message: 'Parking occupancy cannot be greater than its capacity',
    path: ['currentOccupancy']
  }
);

export const parkingRecommendSchema = z.object({
  destinationLat: latitudeSchema,
  destinationLng: longitudeSchema,
  preference: preferenceTypeEnum.default('balanced')
});

// =========================================================================
// FLEET VEHICLE SCHEMAS
// =========================================================================
export const vehicleStatusEnum = z.enum([
  'available',
  'busy',
  'maintenance',
  'offline'
]);

export const vehicleCreateSchema = z.object({
  vehicleName: nameSchema,
  vehicleType: z.string().min(1, 'Vehicle type is required').max(50),
  capacity: positiveNumberSchema.max(100000, 'Capacity exceeds limit'),
  currentLocation: z.object({
    lat: latitudeSchema,
    lng: longitudeSchema
  }).optional(),
  status: vehicleStatusEnum.default('available'),
  fuelType: z.string().max(30).optional()
});

export const vehicleUpdateSchema = vehicleCreateSchema.partial();

// =========================================================================
// FLEET DELIVERY SCHEMAS
// =========================================================================
export const deliveryPriorityEnum = z.enum([
  'low',
  'normal',
  'high',
  'urgent'
]);

export const deliveryCreateSchema = z.object({
  recipientName: nameSchema,
  destination: z.string().min(1, 'Destination is required').max(250),
  priority: deliveryPriorityEnum.default('normal'),
  deliveryWindowStart: z.string().datetime().optional().nullable(),
  deliveryWindowEnd: z.string().datetime().optional().nullable(),
  packageSize: positiveNumberSchema.optional(),
  specialInstructions: z.string().max(500).optional(),
  vehicleId: uuidSchema.optional()
});

export const deliveryUpdateSchema = deliveryCreateSchema.partial().extend({
  status: z.string().optional()
});

export const fleetOptimizeSchema = z.object({
  vehicleId: uuidSchema,
  deliveries: z.array(z.object({
    id: uuidSchema,
    destination: z.string(),
    lat: latitudeSchema,
    lng: longitudeSchema,
    priority: deliveryPriorityEnum,
    packageSize: positiveNumberSchema.optional(),
    windowStart: z.string().datetime().optional().nullable(),
    windowEnd: z.string().datetime().optional().nullable()
  })).min(1, 'At least one delivery is required for optimization')
});

// =========================================================================
// CAMPUS SCHEMAS
// =========================================================================
export const campusConfigSchema = z.object({
  campusName: nameSchema,
  gateLocations: z.array(z.object({
    name: z.string(),
    lat: latitudeSchema,
    lng: longitudeSchema
  })),
  parkingLocations: z.array(uuidSchema),
  shuttleRoutes: z.array(z.object({
    name: z.string(),
    stops: z.array(z.string())
  })),
  vehicleCapacity: positiveNumberSchema,
  expectedDemand: positiveNumberSchema
});

// =========================================================================
// EMERGENCY SCHEMAS
// =========================================================================
export const emergencyTypeEnum = z.enum([
  'cardiac',
  'accident',
  'trauma',
  'respiratory',
  'critical',
  'other'
]);

export const emergencyStartSchema = z.object({
  ambulanceId: uuidSchema.optional().nullable(),
  origin: z.string().min(1, 'Origin is required'),
  hospital: z.string().min(1, 'Hospital is required'),
  emergencyType: emergencyTypeEnum,
  priority: z.enum(['high', 'critical']).default('critical')
});

export const emergencyUpdateSchema = z.object({
  status: z.enum(['active', 'completed', 'cancelled']),
  completedAt: z.string().datetime().optional()
});

// =========================================================================
// VOICE SCHEMAS
// =========================================================================
export const voiceIntentSchema = z.object({
  transcript: z.string().min(1, 'Speech transcript is required'),
  mode: z.enum(['journey', 'emergency', 'fleet', 'campus']).default('journey')
});

export const voiceCommandSchema = z.object({
  command: z.string().min(1),
  activeEventId: uuidSchema.optional()
});

// =========================================================================
// AI RESPONSE ZOD VALIDATIONS (For verifying Gemini outputs)
// =========================================================================

export const aiJourneyIntentOutputSchema = z.object({
  intent: z.string(),
  origin: z.string().nullable(),
  destination: z.string().nullable(),
  departureTime: z.string().nullable(),
  arrivalDeadline: z.string().nullable(),
  transportMode: z.string().nullable(),
  preference: z.string().nullable(),
  missingFields: z.array(z.string())
});

export const aiRouteRecommendationOutputSchema = z.object({
  recommendedRouteId: z.string(),
  reason: z.string(),
  tradeoffs: z.array(z.string()),
  confidence: z.number()
});

export const aiRouteExplanationOutputSchema = z.object({
  summary: z.string(),
  keyReasons: z.array(z.string()),
  tradeoffs: z.array(z.string()),
  warnings: z.array(z.string())
});

export const aiWhatIfSimulationOutputSchema = z.object({
  changes: z.array(z.string()),
  routeChanges: z.array(z.object({
    routeId: z.string(),
    newDurationMinutes: z.number(),
    reason: z.string()
  })),
  recommendedRouteId: z.string(),
  impactSummary: z.string(),
  warnings: z.array(z.string())
});

export const aiFleetOptimizationOutputSchema = z.object({
  recommendedVehicleId: z.string().nullable(),
  recommendedOrder: z.array(z.string()),
  reason: z.string(),
  estimatedDistanceSavedPercent: z.number(),
  estimatedTimeSavedPercent: z.number(),
  estimatedCostSavedPercent: z.number()
});

export const aiCampusRecommendationOutputSchema = z.object({
  recommendationType: z.string(),
  recommendation: z.string(),
  priority: z.string(),
  expectedImpact: z.string(),
  reason: z.string()
});

export const aiEmergencyIntentOutputSchema = z.object({
  intent: z.string(),
  emergencyType: z.string(),
  destination: z.string(),
  priority: z.string(),
  commands: z.array(z.string())
});

export const aiEmergencyVoiceCommandOutputSchema = z.object({
  intent: z.string(),
  target: z.string().nullable(),
  parameters: z.record(z.any()),
  requiresConfirmation: z.boolean()
});

export const aiEmergencyResponseOutputSchema = z.object({
  spokenResponse: z.string(),
  displaySummary: z.string(),
  routeId: z.string(),
  requiresConfirmation: z.boolean()
});
