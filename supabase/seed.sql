-- Seed Parking Locations
insert into public.parking_locations (name, latitude, longitude, capacity, current_occupancy, price, is_active) values
('West Campus Parking Lot A', 37.7749, -122.4194, 200, 45, 2.50, true),
('East Campus Parking Garage B', 37.7794, -122.4104, 350, 280, 4.00, true),
('North Gate Parking Lot C', 37.7858, -122.4064, 150, 15, 1.50, true),
('Main Campus Deck D', 37.7709, -122.4264, 500, 480, 5.00, true),
('South Gate Lot E', 37.7659, -122.4184, 100, 95, 3.00, true);
