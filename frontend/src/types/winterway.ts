export type DataStatus = 'loading' | 'available' | 'empty' | 'unavailable' | 'error';

export interface UserProfile {
  fullName: string;
  email: string;
  locationLabel: string;
  phone: string;
  preferredUnitSystem: 'metric' | 'imperial';
  frontendSessionMode: 'preview' | 'signed-in-demo';
}

export interface VehicleProfileData {
  manufacturer: string;
  model: string;
  vehicleType: string;
  fuelType: string;
  year: string;
  tyreType: string;
  hasABS: boolean;
  hasTractionControl: boolean;
  hasFourWheelDrive: boolean;
}

export interface ChecklistItem {
  id: string;
  category: 'Tyres' | 'Brakes' | 'Emergency Kit' | 'Fuel' | 'Visibility';
  label: string;
  description: string;
  checked: boolean;
}

export interface NotificationSettings {
  fogAlerts: boolean;
  snowWarnings: boolean;
  routeRiskUpdates: boolean;
  communityHazards: boolean;
  vehicleReminders: boolean;
  deliveryChannel: 'in-app' | 'email-future' | 'push-future';
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
}

export interface LocalHazardDraft {
  id: string;
  category: 'Dense Fog' | 'Black Ice' | 'Heavy Snowfall' | 'Road Closure' | 'Low Visibility' | 'Landslide / Debris';
  location: string;
  severity: 'Low' | 'Moderate' | 'High' | 'Severe';
  description: string;
  createdAt: string;
  attachmentName?: string;
  attachmentPreviewUrl?: string;
  attachmentType?: 'image' | 'video';
  status: 'Local Draft (Not Published — Backend Required)';
}

export interface LocalSavedJourneyDraft {
  id: string;
  origin: string;
  destination: string;
  vehicleLabel: string;
  departureWindow: string;
  modePreference: 'Balanced' | 'Lowest Fog Risk' | 'Lowest Snow Risk';
  createdAt: string;
  status: 'Saved Locally (Route Provider Not Connected)';
}
