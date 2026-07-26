export interface BusTelemetry {
  deviceId: string;
  latitude: number;
  longitude: number;
  speed: number;
  heading: number;
  timestamp: string;
  battery: number;
  signal: string;
  ignition: boolean;
  state: number;
}

// Predefined route coordinates starting from the Park (origin) and heading to the Destination in Ilorin, Nigeria
export const SIMULATION_ROUTE = [
  { lat: 8.484754, lng: 4.677777, heading: 0 },      // 0: Booting (At Park)
  { lat: 8.484754, lng: 4.677777, heading: 45 },     // 1: At Park
  { lat: 8.485500, lng: 4.678200, heading: 30 },     // 2: En Route
  { lat: 8.486200, lng: 4.678600, heading: 30 },     // 3: En Route
  { lat: 8.487000, lng: 4.679100, heading: 30 },     // 4: En Route
  { lat: 8.487800, lng: 4.678400, heading: 320 },    // 5: En Route (Turn)
  { lat: 8.488500, lng: 4.677400, heading: 310 },    // 6: En Route
  { lat: 8.489200, lng: 4.676400, heading: 310 },    // 7: En Route
  { lat: 8.490000, lng: 4.675400, heading: 310 },    // 8: En Route
  { lat: 8.490500, lng: 4.674900, heading: 325 },    // 9: En Route (Turn)
  { lat: 8.491500, lng: 4.675000, heading: 5 },      // 10: En Route
  { lat: 8.492500, lng: 4.675100, heading: 5 },      // 11: En Route
  { lat: 8.493500, lng: 4.675200, heading: 5 },      // 12: En Route
  { lat: 8.494200, lng: 4.675800, heading: 75 },     // 13: En Route (Turn)
  { lat: 8.494500, lng: 4.676800, heading: 75 },     // 14: En Route
  { lat: 8.494800, lng: 4.677800, heading: 75 },     // 15: En Route
  { lat: 8.495000, lng: 4.678800, heading: 75 },     // 16: En Route
  { lat: 8.495200, lng: 4.679800, heading: 90 },     // 17: Near Destination
  { lat: 8.495200, lng: 4.679800, heading: 90 },     // 18: Arrived
];

export const getNextTelemetry = (
  step: number,
  currentBattery: number,
  deviceId: string = "BUS001"
): BusTelemetry => {
  const maxSteps = SIMULATION_ROUTE.length;
  const currentStep = step % maxSteps;
  const routePoint = SIMULATION_ROUTE[currentStep];

  let state = 2; // EN ROUTE by default
  let speed = 0;
  let ignition = true;
  let signal = "Excellent";
  let battery = currentBattery;

  // Determine state & behavior based on step
  if (currentStep === 0) {
    state = 0; // BOOTING
    speed = 0;
    ignition = false;
    signal = "Good";
    battery = 82; // Reset battery at boot
  } else if (currentStep === 1) {
    state = 1; // AT PARK
    speed = 0;
    ignition = true;
    signal = "Excellent";
  } else if (currentStep === maxSteps - 1) {
    state = 3; // ARRIVED
    speed = 0;
    ignition = false;
    signal = "Excellent";
    // battery holds
  } else {
    // EN ROUTE: speed fluctuates between 30 and 55
    state = 2;
    ignition = true;
    speed = Math.floor(35 + Math.sin(currentStep * 0.8) * 15 + Math.random() * 5);
    
    // Signal fluctuates slightly
    const signalOptions = ["Excellent", "Good", "Excellent", "Fair"];
    signal = signalOptions[currentStep % signalOptions.length];
    
    // Battery decreases slowly
    if (Math.random() > 0.4 && battery > 10) {
      battery -= 1;
    }
  }

  return {
    deviceId,
    latitude: routePoint.lat,
    longitude: routePoint.lng,
    speed,
    heading: routePoint.heading,
    timestamp: new Date().toISOString(),
    battery,
    signal,
    ignition,
    state,
  };
};

export const MOCK_BUSES = [
  { id: "BUS001", name: "Bus 001 - Ilorin Metro", route: "Park Terminal ➜ Dest Terminal" },
  { id: "BUS002", name: "Bus 002 - Express Way", route: "Terminal West ➜ Airport Link" },
  { id: "BUS003", name: "Bus 003 - Campus Shuttle", route: "Main Gate ➜ Library Square" },
];
