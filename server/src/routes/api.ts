import { Router, Response } from 'express';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth';
import supabase from '../config/supabase';
import logger from '../config/logger';
import GeminiService from '../services/ai/gemini.service';
import { RealtimeRoutingProvider } from '../services/routing/realtime.routing';
import { z } from 'zod';
import {
  journeyAnalyzeSchema,
  journeyCreateSchema,
  parkingRecommendSchema,
  vehicleCreateSchema,
  vehicleUpdateSchema,
  deliveryCreateSchema,
  deliveryUpdateSchema,
  fleetOptimizeSchema,
  emergencyStartSchema,
  voiceIntentSchema
} from '../schemas/validation';

const router = Router();
const routingProvider = new RealtimeRoutingProvider();

// Helper for standardized success responses
function sendSuccess(res: Response, data: any, status = 200) {
  return res.status(status).json({
    success: true,
    data,
    error: null,
    requestId: res.req.headers['x-request-id'] || 'system-' + Date.now()
  });
}

// Helper for standardized error responses
function sendError(res: Response, code: string, message: string, status = 400) {
  return res.status(status).json({
    success: false,
    data: null,
    error: { code, message },
    requestId: res.req.headers['x-request-id'] || 'system-' + Date.now()
  });
}

// =========================================================================
// HEALTH
// =========================================================================
router.get('/health', (req, res) => {
  sendSuccess(res, { status: 'healthy', timestamp: new Date().toISOString() });
});

// =========================================================================
// PROFILE & PREFERENCES
// =========================================================================
router.get('/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  sendSuccess(res, req.profile);
});

router.patch('/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { displayName, phone, preferences } = req.body;
    
    const updateData: any = {
      updated_at: new Date().toISOString()
    };
    
    if (displayName !== undefined) updateData.full_name = displayName;
    if (phone !== undefined) updateData.phone = phone;
    if (preferences !== undefined) updateData.preferences = preferences;

    const { data, error } = await supabase
      .from('profiles')
      .update(updateData)
      .eq('id', req.profile?.id)
      .select()
      .single();

    if (error) throw error;
    sendSuccess(res, data);
  } catch (err: any) {
    logger.error(`Error updating profile: ${err.message}`);
    sendError(res, 'UPDATE_FAILED', 'Failed to update profile.');
  }
});

router.get('/preferences', requireAuth, (req: AuthenticatedRequest, res) => {
  sendSuccess(res, req.profile?.preferences || {});
});

router.patch('/preferences', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const preferences = req.body.preferences || {};
    const currentPrefs = req.profile?.preferences || {};
    const mergedPrefs = { ...currentPrefs, ...preferences };

    const { data, error } = await supabase
      .from('profiles')
      .update({
        preferences: mergedPrefs,
        updated_at: new Date().toISOString()
      })
      .eq('id', req.profile?.id)
      .select()
      .single();

    if (error) throw error;
    sendSuccess(res, data.preferences);
  } catch (err: any) {
    logger.error(`Error updating preferences: ${err.message}`);
    sendError(res, 'UPDATE_FAILED', 'Failed to save preferences.');
  }
});

// =========================================================================
// SAVED PLACES
// =========================================================================
const savedPlaceCreateSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  latitude: z.number().refine(val => val >= -90 && val <= 90),
  longitude: z.number().refine(val => val >= -180 && val <= 180),
  address: z.string().max(300).optional(),
  type: z.enum(['home', 'work', 'college', 'hospital', 'favorite'])
});

router.get('/saved-places', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { data, error } = await supabase
      .from('saved_places')
      .select('*')
      .eq('user_id', req.profile?.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    sendSuccess(res, data || []);
  } catch (err: any) {
    logger.error(`Error loading saved places: ${err.message}`);
    sendSuccess(res, []);
  }
});

router.post('/saved-places', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const validated = savedPlaceCreateSchema.parse(req.body);
    const { data, error } = await supabase
      .from('saved_places')
      .insert({
        user_id: req.profile?.id,
        name: validated.name,
        latitude: validated.latitude,
        longitude: validated.longitude,
        address: validated.address || '',
        type: validated.type
      })
      .select()
      .single();

    if (error) throw error;
    sendSuccess(res, data, 201);
  } catch (err: any) {
    if (err.name === 'ZodError') return sendError(res, 'VALIDATION_ERROR', err.errors[0].message);
    logger.error(`Error creating saved place: ${err.message}`);
    sendError(res, 'INSERT_FAILED', 'Failed to bookmark location.');
  }
});

router.delete('/saved-places/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { error } = await supabase
      .from('saved_places')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.profile?.id);

    if (error) throw error;
    sendSuccess(res, { message: 'Place deleted successfully' });
  } catch (err: any) {
    logger.error(`Error deleting place: ${err.message}`);
    sendError(res, 'DELETE_FAILED', 'Failed to delete saved place.');
  }
});

// =========================================================================
// JOURNEYS
// =========================================================================
router.post('/journeys/analyze', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const validated = journeyAnalyzeSchema.parse(req.body);
    
    // Simulate candidate routes using OSRM real-time engine
    const routes = await routingProvider.getRoutes(
      validated.origin,
      validated.destination,
      validated.transportMode,
      validated.preference
    );

    // Call Gemini to get an explanation
    const explanation = await GeminiService.explainRoute(routes, validated.preference);

    sendSuccess(res, {
      routes,
      aiExplanation: explanation
    });
  } catch (err: any) {
    if (err.name === 'ZodError') {
      return sendError(res, 'VALIDATION_ERROR', err.errors[0].message);
    }
    logger.error(`Error analyzing journey: ${err.message}`);
    sendError(res, 'INTERNAL_SERVER_ERROR', 'Failed to analyze journey.');
  }
});

router.post('/journeys', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const validated = journeyCreateSchema.parse(req.body);

    const { data, error } = await supabase
      .from('journeys')
      .insert({
        user_id: req.profile?.id,
        origin_text: validated.origin,
        destination_text: validated.destination,
        origin_lat: validated.originLat || 37.7749,
        origin_lng: validated.originLng || -122.4194,
        destination_lat: validated.destinationLat || 37.7858,
        destination_lng: validated.destinationLng || -122.4064,
        departure_time: validated.departureTime || new Date().toISOString(),
        arrival_deadline: validated.arrivalDeadline,
        transport_mode: validated.transportMode,
        preference: validated.preference,
        selected_route: validated.selectedRoute || {}
      })
      .select()
      .single();

    if (error) throw error;
    sendSuccess(res, data, 201);
  } catch (err: any) {
    if (err.name === 'ZodError') return sendError(res, 'VALIDATION_ERROR', err.errors[0].message);
    logger.error(`Error saving journey: ${err.message}`);
    sendError(res, 'INTERNAL_SERVER_ERROR', 'Failed to save journey.');
  }
});

router.get('/journeys', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { data, error } = await supabase
      .from('journeys')
      .select('*')
      .eq('user_id', req.profile?.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    sendSuccess(res, data || []);
  } catch (err: any) {
    logger.error(`Error retrieving journeys: ${err.message}`);
    sendSuccess(res, []);
  }
});

router.get('/journeys/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { data, error } = await supabase
      .from('journeys')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.profile?.id)
      .single();

    if (error) {
      return sendError(res, 'NOT_FOUND', 'Journey not found', 404);
    }

    sendSuccess(res, data);
  } catch (err: any) {
    sendError(res, 'INTERNAL_SERVER_ERROR', 'Failed to fetch journey.');
  }
});

router.delete('/journeys/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { error } = await supabase
      .from('journeys')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.profile?.id);

    if (error) throw error;
    sendSuccess(res, { message: 'Journey deleted successfully' });
  } catch (err: any) {
    sendError(res, 'INTERNAL_SERVER_ERROR', 'Failed to delete journey.');
  }
});

// =========================================================================
// ROUTES & SIMULATOR
// =========================================================================
router.post('/routes/compare', requireAuth, async (req, res) => {
  try {
    const { routes, preference } = req.body;
    if (!routes || !Array.isArray(routes)) {
      return sendError(res, 'VALIDATION_ERROR', 'Routes list is required.');
    }
    const explanation = await GeminiService.explainRoute(routes, preference || 'balanced');
    sendSuccess(res, { explanation });
  } catch (err: any) {
    sendError(res, 'INTERNAL_SERVER_ERROR', err.message);
  }
});

router.post('/routes/simulate', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { origin, destination, transportMode, preference, baseScenario, modifiedScenario } = req.body;
    
    // 1. Recalculate base route options
    const baseRoutes = await routingProvider.getRoutes(
      origin || 'College',
      destination || 'Railway Station',
      transportMode || 'car',
      preference || 'balanced',
      baseScenario
    );

    // 2. Recalculate modified route options
    const modifiedRoutes = await routingProvider.getRoutes(
      origin || 'College',
      destination || 'Railway Station',
      transportMode || 'car',
      preference || 'balanced',
      modifiedScenario
    );

    // 3. Ask AI to analyze the simulation impact
    const aiSimAnalysis = await GeminiService.simulateMobilityScenario(baseScenario, modifiedScenario);

    // 4. Save simulation to database
    const { error } = await supabase.from('simulations').insert({
      user_id: req.profile?.id,
      base_scenario: baseScenario,
      modified_scenario: modifiedScenario,
      before_result: { routeId: baseRoutes[0]?.id, duration: baseRoutes[0]?.durationMinutes, score: baseRoutes[0]?.mobilityScore },
      after_result: { routeId: modifiedRoutes[0]?.id, duration: modifiedRoutes[0]?.durationMinutes, score: modifiedRoutes[0]?.mobilityScore }
    });

    if (error) {
      logger.warn(`Could not save simulation record: ${error.message}`);
    }

    sendSuccess(res, {
      before: baseRoutes,
      after: modifiedRoutes,
      analysis: aiSimAnalysis
    });
  } catch (err: any) {
    logger.error(`Error running simulation: ${err.message}`);
    sendError(res, 'INTERNAL_SERVER_ERROR', 'Failed to calculate simulation.');
  }
});

// =========================================================================
// PARKING
// =========================================================================
router.get('/parking', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('parking_locations')
      .select('*')
      .eq('is_active', true);

    if (error) throw error;
    sendSuccess(res, data || []);
  } catch (err: any) {
    logger.error(`Error retrieving parking: ${err.message}`);
    sendError(res, 'DATABASE_ERROR', 'Failed to retrieve parking locations.');
  }
});

router.post('/parking/recommend', requireAuth, async (req, res) => {
  try {
    const validated = parkingRecommendSchema.parse(req.body);
    
    // Retrieve parking slots
    const { data: parkingLots, error } = await supabase
      .from('parking_locations')
      .select('*')
      .eq('is_active', true);

    if (error || !parkingLots || parkingLots.length === 0) {
      return sendError(res, 'NO_DATA', 'No active parking facilities found. Please seed your database.');
    }

    const recommendations = parkingLots.map(lot => {
      const distance = Math.sqrt(
        Math.pow(lot.latitude - validated.destinationLat, 2) +
        Math.pow(lot.longitude - validated.destinationLng, 2)
      ) * 111.32; // Approx distance in km
      
      const availabilityPercent = ((lot.capacity - lot.current_occupancy) / lot.capacity) * 100;
      
      let score = 50;
      score -= lot.price * 5;
      score += availabilityPercent * 0.4;
      score -= distance * 10;
      
      const roundedScore = Math.max(10, Math.min(100, Math.round(score)));

      return {
        ...lot,
        estimatedDistanceKm: Math.round(distance * 10) / 10,
        estimatedWalkingMinutes: Math.round(distance * 12),
        availabilityPercent: Math.round(availabilityPercent),
        recommendationScore: roundedScore
      };
    }).sort((a, b) => b.recommendationScore - a.recommendationScore);

    sendSuccess(res, {
      recommendedParking: recommendations[0],
      options: recommendations
    });
  } catch (err: any) {
    if (err.name === 'ZodError') {
      return sendError(res, 'VALIDATION_ERROR', err.errors[0].message);
    }
    sendError(res, 'INTERNAL_SERVER_ERROR', 'Failed to calculate parking recommendation.');
  }
});

// =========================================================================
// FLEET MANAGEMENT
// =========================================================================
router.get('/fleet/vehicles', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { data, error } = await supabase
      .from('vehicles')
      .select('*')
      .eq('owner_id', req.profile?.id);

    if (error) throw error;
    sendSuccess(res, data || []);
  } catch (err: any) {
    logger.error(`Error loading vehicles: ${err.message}`);
    sendSuccess(res, []);
  }
});

router.post('/fleet/vehicles', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const validated = vehicleCreateSchema.parse(req.body);
    const { data, error } = await supabase
      .from('vehicles')
      .insert({
        owner_id: req.profile?.id,
        name: validated.vehicleName,
        vehicle_type: validated.vehicleType,
        capacity: validated.capacity,
        current_lat: validated.currentLocation?.lat || 37.7749,
        current_lng: validated.currentLocation?.lng || -122.4194,
        fuel_type: validated.fuelType || 'Electric',
        status: validated.status
      })
      .select()
      .single();

    if (error) throw error;
    sendSuccess(res, data, 201);
  } catch (err: any) {
    if (err.name === 'ZodError') return sendError(res, 'VALIDATION_ERROR', err.errors[0].message);
    logger.error(`Error creating vehicle: ${err.message}`);
    sendError(res, 'INSERT_FAILED', 'Failed to register vehicle.');
  }
});

router.patch('/fleet/vehicles/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const validated = vehicleUpdateSchema.parse(req.body);
    const { data, error } = await supabase
      .from('vehicles')
      .update({
        name: validated.vehicleName,
        status: validated.status,
        capacity: validated.capacity
      })
      .eq('id', req.params.id)
      .eq('owner_id', req.profile?.id)
      .select()
      .single();

    if (error) throw error;
    sendSuccess(res, data);
  } catch (err: any) {
    sendError(res, 'UPDATE_FAILED', err.message);
  }
});

router.delete('/fleet/vehicles/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { error } = await supabase
      .from('vehicles')
      .delete()
      .eq('id', req.params.id)
      .eq('owner_id', req.profile?.id);

    if (error) throw error;
    sendSuccess(res, { message: 'Vehicle deleted' });
  } catch (err: any) {
    sendError(res, 'DELETE_FAILED', err.message);
  }
});

router.get('/fleet/deliveries', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { data, error } = await supabase
      .from('deliveries')
      .select('*')
      .eq('fleet_manager_id', req.profile?.id);

    if (error) throw error;
    sendSuccess(res, data || []);
  } catch (err: any) {
    logger.error(`Error loading deliveries: ${err.message}`);
    sendSuccess(res, []);
  }
});

router.post('/fleet/deliveries', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const validated = deliveryCreateSchema.parse(req.body);
    
    // Geocode destination address to get real-time coordinate coordinates
    const coords = await routingProvider.geocode(validated.destination);

    const { data, error } = await supabase
      .from('deliveries')
      .insert({
        fleet_manager_id: req.profile?.id,
        recipient_name: validated.recipientName,
        destination_text: validated.destination,
        latitude: coords.lat,
        longitude: coords.lng,
        priority: validated.priority,
        package_size: validated.packageSize || 1.0,
        window_start: validated.deliveryWindowStart,
        window_end: validated.deliveryWindowEnd,
        special_instructions: validated.specialInstructions,
        vehicle_id: validated.vehicleId
      })
      .select()
      .single();

    if (error) throw error;
    sendSuccess(res, data, 201);
  } catch (err: any) {
    if (err.name === 'ZodError') return sendError(res, 'VALIDATION_ERROR', err.errors[0].message);
    logger.error(`Error creating delivery: ${err.message}`);
    sendError(res, 'INSERT_FAILED', 'Failed to create delivery.');
  }
});

router.patch('/fleet/deliveries/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const validated = deliveryUpdateSchema.parse(req.body);
    const { data, error } = await supabase
      .from('deliveries')
      .update({
        status: validated.status,
        vehicle_id: validated.vehicleId
      })
      .eq('id', req.params.id)
      .eq('fleet_manager_id', req.profile?.id)
      .select()
      .single();

    if (error) throw error;
    sendSuccess(res, data);
  } catch (err: any) {
    sendError(res, 'UPDATE_FAILED', err.message);
  }
});

router.delete('/fleet/deliveries/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { error } = await supabase
      .from('deliveries')
      .delete()
      .eq('id', req.params.id)
      .eq('fleet_manager_id', req.profile?.id);

    if (error) throw error;
    sendSuccess(res, { message: 'Delivery deleted' });
  } catch (err: any) {
    sendError(res, 'DELETE_FAILED', err.message);
  }
});

router.post('/fleet/optimize', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const validated = fleetOptimizeSchema.parse(req.body);
    
    const { data: vehicle } = await supabase
      .from('vehicles')
      .select('*')
      .eq('id', validated.vehicleId)
      .eq('owner_id', req.profile?.id)
      .single();

    if (!vehicle) {
      return sendError(res, 'VEHICLE_NOT_FOUND', 'Could not locate vehicle in active database.');
    }

    const optimization = await GeminiService.optimizeFleet(vehicle, validated.deliveries);

    // Get starting point from active vehicle coordinates
    const start = { lat: vehicle.current_lat || 37.7749, lng: vehicle.current_lng || -122.4194 };

    // Calculate unoptimized sequence metrics
    const waypointsBefore = [start, ...validated.deliveries.map(d => ({ lat: d.lat, lng: d.lng }))];
    const unoptimizedRoute = await routingProvider.getMultiWaypointRoute(waypointsBefore);

    // Reorder based on optimized sequence
    const optimizedDeliveries = optimization.recommendedOrder
      .map((id: string) => validated.deliveries.find((d: any) => d.id === id))
      .filter((d: any): d is typeof validated.deliveries[number] => !!d);

    // Calculate optimized sequence metrics
    const waypointsAfter = [start, ...optimizedDeliveries.map((d: any) => ({ lat: d.lat, lng: d.lng }))];
    const optimizedRoute = await routingProvider.getMultiWaypointRoute(waypointsAfter);

    const beforeMetrics = {
      distanceKm: Math.round(unoptimizedRoute.distanceKm * 10) / 10,
      durationMinutes: Math.round(unoptimizedRoute.durationMinutes),
      estimatedCost: Math.round(unoptimizedRoute.distanceKm * 12.5) // ₹12.5 per km base driving rate
    };

    const afterMetrics = {
      distanceKm: Math.round(optimizedRoute.distanceKm * 10) / 10,
      durationMinutes: Math.round(optimizedRoute.durationMinutes),
      estimatedCost: Math.round(optimizedRoute.distanceKm * 12.5)
    };

    const { error } = await supabase.from('fleet_optimizations').insert({
      fleet_manager_id: req.profile?.id,
      vehicle_id: validated.vehicleId,
      input_data: validated,
      before_metrics: beforeMetrics,
      after_metrics: afterMetrics,
      optimized_route: { order: optimization.recommendedOrder, coordinates: optimizedRoute.coordinates },
      ai_explanation: optimization.reason
    });

    if (error) {
      logger.error(`Save fleet optimization failed: ${error.message}`);
    }

    sendSuccess(res, {
      before: beforeMetrics,
      after: afterMetrics,
      recommendedOrder: optimization.recommendedOrder,
      aiExplanation: optimization.reason,
      routePath: optimizedRoute.coordinates
    });
  } catch (err: any) {
    if (err.name === 'ZodError') return sendError(res, 'VALIDATION_ERROR', err.errors[0].message);
    sendError(res, 'INTERNAL_SERVER_ERROR', err.message);
  }
});

// =========================================================================
// CAMPUS MOBILITY
// =========================================================================
router.get('/campus/dashboard', requireAuth, async (req, res) => {
  try {
    const metrics = {
      gateCongestion: [
        { gate: 'Main Gate 1', level: 'Severe', delayMinutes: 18, lat: 37.7749, lng: -122.4194 },
        { gate: 'North Gate 2', level: 'Low', delayMinutes: 2, lat: 37.7858, lng: -122.4064 },
        { gate: 'East Gate 3', level: 'Medium', delayMinutes: 6, lat: 37.7794, lng: -122.4104 }
      ],
      parkingOccupancy: [
        { name: 'West Lot A', occupancyPercent: 22 },
        { name: 'East Garage B', occupancyPercent: 80 },
        { name: 'North Lot C', occupancyPercent: 10 }
      ],
      shuttleUtilization: [
        { id: '1', name: 'Alpha Loop', status: 'active', occupancy: '14/30 students' },
        { id: '2', name: 'Express Connector', status: 'active', occupancy: '28/30 students' }
      ]
    };
    sendSuccess(res, metrics);
  } catch (err: any) {
    sendError(res, 'INTERNAL_SERVER_ERROR', err.message);
  }
});

router.post('/campus/predict', requireAuth, async (req, res) => {
  try {
    const prediction = {
      predictedPassengerDemandPercent: 85,
      predictedPeakHour: '08:30 AM - 08:50 AM',
      hotspots: ['Main Gate 1', 'Engineering Hall Shuttle Stop'],
      alerts: ['Gate 1 predicted to experience severe congestion during standard check-ins.']
    };
    sendSuccess(res, prediction);
  } catch (err: any) {
    sendError(res, 'INTERNAL_SERVER_ERROR', err.message);
  }
});

router.post('/campus/recommend', requireAuth, async (req, res) => {
  try {
    const metrics = req.body.metrics || {};
    const aiRecommendation = await GeminiService.generateCampusRecommendation(metrics);
    sendSuccess(res, aiRecommendation);
  } catch (err: any) {
    sendError(res, 'INTERNAL_SERVER_ERROR', err.message);
  }
});

// =========================================================================
// EMERGENCY
// =========================================================================
router.post('/emergency/start', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const validated = emergencyStartSchema.parse(req.body);

    // Resolve OSRM paths dynamically
    const routes = await routingProvider.getRoutes(
      validated.origin,
      validated.hospital,
      'car',
      'emergency'
    );

    const primaryRoute = routes[0];
    const alternativeRoute = routes[1] || routes[0];

    const { data, error } = await supabase
      .from('emergency_events')
      .insert({
        operator_id: req.profile?.id,
        ambulance_id: validated.ambulanceId || null,
        emergency_type: validated.emergencyType,
        priority: validated.priority,
        origin_text: validated.origin,
        destination_text: validated.hospital,
        recommended_route: primaryRoute,
        alternative_route: alternativeRoute,
        estimated_eta_minutes: primaryRoute?.durationMinutes || 10,
        reliability_score: primaryRoute?.reliabilityScore || 90,
        status: 'active'
      })
      .select()
      .single();

    if (error) {
      logger.error(`Start emergency save failed: ${error.message}`);
      return sendError(res, 'INSERT_FAILED', 'Failed to dispatch emergency service.');
    }

    sendSuccess(res, data, 201);
  } catch (err: any) {
    if (err.name === 'ZodError') return sendError(res, 'VALIDATION_ERROR', err.errors[0].message);
    sendError(res, 'INTERNAL_SERVER_ERROR', err.message);
  }
});

router.post('/emergency/hospitals', requireAuth, async (req, res) => {
  try {
    const hospitals = [
      { name: 'City Central Hospital', emergencyAvailability: 'Green (High)', distanceKm: 2.1, etaMinutes: 5, suitability: 'Excellent (Trauma/Cardiac Unit active)', capacityStatus: 'Normal capacity' },
      { name: 'Mercy Memorial Hospital', emergencyAvailability: 'Yellow (Medium)', distanceKm: 4.8, etaMinutes: 9, suitability: 'Good (ICU beds available)', capacityStatus: 'Nearing capacity' },
      { name: 'Valley Medical Center', emergencyAvailability: 'Red (Restricted)', distanceKm: 7.2, etaMinutes: 14, suitability: 'Fair (Delays in admitting non-trauma)', capacityStatus: 'Full capacity' }
    ];
    sendSuccess(res, hospitals);
  } catch (err: any) {
    sendError(res, 'INTERNAL_SERVER_ERROR', err.message);
  }
});

router.post('/emergency/:id/complete', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { error } = await supabase
      .from('emergency_events')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString()
      })
      .eq('id', req.params.id)
      .eq('operator_id', req.profile?.id);

    if (error) throw error;
    sendSuccess(res, { message: 'Emergency event logged and completed.' });
  } catch (err: any) {
    sendError(res, 'UPDATE_FAILED', 'Failed to update emergency log.');
  }
});

router.get('/emergency/history', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { data, error } = await supabase
      .from('emergency_events')
      .select('*')
      .eq('operator_id', req.profile?.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    sendSuccess(res, data || []);
  } catch (err: any) {
    sendSuccess(res, []);
  }
});

// =========================================================================
// VOICE COMMANDS & DIALOGUE AGENTS
// =========================================================================
router.post('/voice/intent', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const validated = voiceIntentSchema.parse(req.body);
    
    let aiResponse;
    if (validated.mode === 'emergency') {
      aiResponse = await GeminiService.analyzeEmergency(validated.transcript);
    } else {
      aiResponse = await GeminiService.analyzeJourney(validated.transcript);
    }

    const { error } = await supabase.from('voice_sessions').insert({
      user_id: req.profile?.id,
      mode: validated.mode,
      transcript: validated.transcript,
      response_text: `Extracted intent: ${aiResponse.intent || 'Unknown'}`,
      intent: aiResponse
    });

    if (error) {
      logger.warn(`Could not save voice session trace: ${error.message}`);
    }

    sendSuccess(res, aiResponse);
  } catch (err: any) {
    if (err.name === 'ZodError') return sendError(res, 'VALIDATION_ERROR', err.errors[0].message);
    sendError(res, 'INTERNAL_SERVER_ERROR', err.message);
  }
});

router.post('/voice/respond', requireAuth, async (req, res) => {
  try {
    const { commandResult, currentRoute } = req.body;
    const voiceReply = await GeminiService.generateEmergencyResponse(commandResult, currentRoute);
    sendSuccess(res, voiceReply);
  } catch (err: any) {
    sendError(res, 'INTERNAL_SERVER_ERROR', err.message);
  }
});

export default router;
