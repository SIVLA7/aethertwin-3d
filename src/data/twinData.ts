export type ViewMode = 'glass' | 'thermal' | 'energy';
export type IncidentId = 'none' | 'thermal_spike' | 'water_leak' | 'grid_surge';

export interface SensorNode {
  id: string;
  floor: 1 | 2 | 3;
  name: string;
  subsystem: string;
  hardware: string;
  position: [number, number, number];
  cameraTarget: [number, number, number];
  cameraPos: [number, number, number];
  metrics: {
    primaryLabel: string;
    primaryValue: string;
    secondaryLabel: string;
    secondaryValue: string;
    status: 'OPTIMAL' | 'WARNING' | 'CRITICAL';
  };
  aiSummary: string;
}

export interface IncidentScenario {
  id: IncidentId;
  label: string;
  severity: 'NOMINAL' | 'CRITICAL';
  affectedSensorId: string;
  headline: string;
  autonomousActions: string[];
  estimatedSavings: string;
  responseTime: string;
}

export const SENSOR_NODES: SensorNode[] = [
  {
    id: 'roof-solar',
    floor: 3,
    name: 'Solar Array & Microgrid Inverter',
    subsystem: 'Renewable Generation',
    hardware: 'AetherGrid MPPT-48K + Turbines',
    position: [1.4, 2.55, 0.8],
    cameraTarget: [0.5, 2.3, 0.3],
    cameraPos: [5.5, 5.2, 5.8],
    metrics: {
      primaryLabel: 'Net Output',
      primaryValue: '42.8 kW',
      secondaryLabel: 'Self-Sufficiency',
      secondaryValue: '84%',
      status: 'OPTIMAL',
    },
    aiSummary:
      'Photovoltaic array operating at peak efficiency. Excess energy is routing down the vertical busbar to Level 01 battery banks.',
  },
  {
    id: 'l2-climate',
    floor: 2,
    name: 'Executive HVAC & CO₂ Matrix',
    subsystem: 'Spatial Microclimate',
    hardware: 'HDL-Buspro AirSense Pro',
    position: [-1.2, 1.35, 0.9],
    cameraTarget: [-0.5, 1.2, 0.4],
    cameraPos: [-5.4, 3.6, 5.6],
    metrics: {
      primaryLabel: 'Air Quality',
      primaryValue: '412 ppm CO₂',
      secondaryLabel: 'Zone Temp',
      secondaryValue: '21.8 °C',
      status: 'OPTIMAL',
    },
    aiSummary:
      'Variable refrigerant flow and supply ventilation balanced automatically based on real-time occupancy density.',
  },
  {
    id: 'l2-water',
    floor: 2,
    name: 'Smart Riser & Acoustic Leak Guard',
    subsystem: 'Active Hydraulic Safety',
    hardware: 'DN32 Motorized Servo Valve',
    position: [1.3, 1.3, -0.9],
    cameraTarget: [0.6, 1.1, -0.4],
    cameraPos: [5.6, 3.4, -5.2],
    metrics: {
      primaryLabel: 'Line Pressure',
      primaryValue: '3.4 bar',
      secondaryLabel: 'Servo Valve',
      secondaryValue: 'ARMED / OPEN',
      status: 'OPTIMAL',
    },
    aiSummary:
      'Ultrasonic flow telemetry confirms zero micro-leaks across wet-zone risers. Servo cutoff latency calibrated at 380ms.',
  },
  {
    id: 'l1-server',
    floor: 1,
    name: 'Core Server Rack & Buspro Gateway',
    subsystem: 'Compute & DIN-Rail Backbone',
    hardware: 'Liquid-Cooled Rack + HDL IP Core',
    position: [0.0, 0.25, 0.2],
    cameraTarget: [0.0, 0.2, 0.0],
    cameraPos: [4.8, 2.4, 5.4],
    metrics: {
      primaryLabel: 'Rack Thermal',
      primaryValue: '24.2 °C',
      secondaryLabel: 'Bus Load',
      secondaryValue: '19% (98 Nodes)',
      status: 'OPTIMAL',
    },
    aiSummary:
      'Primary DIN-rail logic controllers and edge inference servers operating within nominal thermal envelope.',
  },
];

export const INCIDENT_SCENARIOS: Record<IncidentId, IncidentScenario> = {
  none: {
    id: 'none',
    label: 'Nominal Operation',
    severity: 'NOMINAL',
    affectedSensorId: 'roof-solar',
    headline: 'All 98 Spatial Telemetry Nodes Synchronized',
    autonomousActions: [
      'Continuous predictive HVAC & daylight harvesting active',
      'Zero hydraulic anomalies across all 3 vertical risers',
      'Microgrid exporting +6.4 kW surplus to storage',
    ],
    estimatedSavings: '$4,820 / mo',
    responseTime: '12 ms edge loop',
  },
  thermal_spike: {
    id: 'thermal_spike',
    label: 'Server Overheat',
    severity: 'CRITICAL',
    affectedSensorId: 'l1-server',
    headline: 'CRITICAL: Level 01 Rack Thermal Runaway (48.9 °C)',
    autonomousActions: [
      'Boosted Level 01 chiller loop & roof exhaust turbines to 100%',
      'Migrated non-critical AI inference workloads to edge fallback',
      'Dispatched priority alert & thermal map to facility engineer',
    ],
    estimatedSavings: '$38,000 hardware saved',
    responseTime: '0.4s automated containment',
  },
  water_leak: {
    id: 'water_leak',
    label: 'Water Riser Breach',
    severity: 'CRITICAL',
    affectedSensorId: 'l2-water',
    headline: 'CRITICAL: Acoustic Pipe Breach Detected on Level 02',
    autonomousActions: [
      'Closed main motorized DN32 riser valves in 380 milliseconds',
      'Cut power to Level 02 floor-level electrical circuits for safety',
      'Isolated affected wet zone while keeping Level 01 & 03 online',
    ],
    estimatedSavings: '$64,500 flood damage prevented',
    responseTime: '0.38s valve shutoff',
  },
  grid_surge: {
    id: 'grid_surge',
    label: 'Peak Grid Outage',
    severity: 'CRITICAL',
    affectedSensorId: 'roof-solar',
    headline: 'ALERT: External Utility Grid Drop — Island Mode Engaged',
    autonomousActions: [
      'Switched building to autonomous Solar + Battery Island Mode (<15ms)',
      'Dimmed architectural facade & non-essential HVAC by 40%',
      'Guaranteed 14.5 hours of uninterrupted core server & security uptime',
    ],
    estimatedSavings: '100% Zero-Downtime SLA',
    responseTime: '14ms seamless transfer',
  },
};
