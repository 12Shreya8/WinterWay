import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  ChecklistItem,
  LocalHazardDraft,
  LocalSavedJourneyDraft,
  NotificationSettings,
  UserProfile,
  VehicleProfileData,
} from '../types/winterway';

interface WinterWayContextValue {
  profile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>) => void;
  resetSession: () => void;

  vehicle: VehicleProfileData;
  updateVehicle: (patch: Partial<VehicleProfileData>) => void;
  hasConfiguredVehicle: boolean;

  checklist: ChecklistItem[];
  toggleChecklistItem: (id: string) => void;
  resetChecklist: () => void;

  notifications: NotificationSettings;
  updateNotifications: (patch: Partial<NotificationSettings>) => void;

  hazardDrafts: LocalHazardDraft[];
  addHazardDraft: (draft: Omit<LocalHazardDraft, 'id' | 'createdAt' | 'status'>) => void;
  removeHazardDraft: (id: string) => void;

  savedJourneyDrafts: LocalSavedJourneyDraft[];
  addSavedJourneyDraft: (
    draft: Omit<LocalSavedJourneyDraft, 'id' | 'createdAt' | 'status'>
  ) => void;
  removeSavedJourneyDraft: (id: string) => void;

  globalSearch: string;
  setGlobalSearch: (val: string) => void;

  snowfallEnabled: boolean;
  setSnowfallEnabled: (val: boolean) => void;
}

const DEFAULT_PROFILE: UserProfile = {
  fullName: 'WinterWay Traveler',
  email: '',
  locationLabel: 'No location selected',
  phone: '',
  preferredUnitSystem: 'metric',
  frontendSessionMode: 'preview',
};

const DEFAULT_VEHICLE: VehicleProfileData = {
  manufacturer: '',
  model: '',
  vehicleType: '',
  fuelType: '',
  year: '',
  tyreType: '',
  hasABS: false,
  hasTractionControl: false,
  hasFourWheelDrive: false,
};

const DEFAULT_CHECKLIST: ChecklistItem[] = [
  {
    id: 'tyre-tread',
    category: 'Tyres',
    label: 'Inspect tyre tread depth & winter rating',
    description: 'Confirm adequate tread depth and winter/all-weather suitability for cold roads.',
    checked: false,
  },
  {
    id: 'tyre-pressure',
    category: 'Tyres',
    label: 'Verify cold tyre inflation pressure',
    description: 'Cold ambient temperatures drop tyre pressure; verify against manufacturer spec.',
    checked: false,
  },
  {
    id: 'brakes-check',
    category: 'Brakes',
    label: 'Test brake responsiveness and ABS warning light',
    description: 'Ensure brake pads, fluid, and anti-lock braking indicators are normal.',
    checked: false,
  },
  {
    id: 'defroster-wipers',
    category: 'Visibility',
    label: 'Check windshield wipers, washer fluid & defroster',
    description: 'Top up freeze-resistant washer fluid and verify front/rear defrosters.',
    checked: false,
  },
  {
    id: 'lights-fog',
    category: 'Visibility',
    label: 'Verify headlights, fog lamps & hazard indicators',
    description: 'Clean snow or salt residue from lenses before entering low-visibility zones.',
    checked: false,
  },
  {
    id: 'fuel-battery',
    category: 'Fuel',
    label: 'Maintain adequate fuel or EV charge reserve',
    description: 'Keep sufficient fuel or battery buffer in case of weather-related delays.',
    checked: false,
  },
  {
    id: 'emergency-kit',
    category: 'Emergency Kit',
    label: 'Pack winter emergency kit (blanket, flashlight, first aid)',
    description: 'Include warm layers, ice scraper, portable charger, and high-visibility triangle.',
    checked: false,
  },
  {
    id: 'recovery-gear',
    category: 'Emergency Kit',
    label: 'Carry traction aid / snow chains if travelling through passes',
    description: 'Recommended for steep gradients or unploughed mountain corridors.',
    checked: false,
  },
];

const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  fogAlerts: true,
  snowWarnings: true,
  routeRiskUpdates: true,
  communityHazards: false,
  vehicleReminders: true,
  deliveryChannel: 'in-app',
  quietHoursEnabled: false,
  quietHoursStart: '22:00',
  quietHoursEnd: '06:30',
};

const STORAGE_KEY = 'winterway_frontend_state_v1';

const WinterWayContext = createContext<WinterWayContextValue | undefined>(undefined);

function loadStoredState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export const WinterWayProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const stored = loadStoredState();

  const [profile, setProfile] = useState<UserProfile>(
    stored?.profile ?? DEFAULT_PROFILE
  );
  const [vehicle, setVehicle] = useState<VehicleProfileData>(
    stored?.vehicle ?? DEFAULT_VEHICLE
  );
  const [checklist, setChecklist] = useState<ChecklistItem[]>(
    stored?.checklist ?? DEFAULT_CHECKLIST
  );
  const [notifications, setNotifications] = useState<NotificationSettings>(
    stored?.notifications ?? DEFAULT_NOTIFICATIONS
  );
  const [hazardDrafts, setHazardDrafts] = useState<LocalHazardDraft[]>(
    stored?.hazardDrafts ?? []
  );
  const [savedJourneyDrafts, setSavedJourneyDrafts] = useState<LocalSavedJourneyDraft[]>(
    stored?.savedJourneyDrafts ?? []
  );
  const [globalSearch, setGlobalSearch] = useState('');
  const [snowfallEnabled, setSnowfallEnabled] = useState<boolean>(
    stored?.snowfallEnabled ?? true
  );

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          profile,
          vehicle,
          checklist,
          notifications,
          hazardDrafts,
          savedJourneyDrafts,
          snowfallEnabled,
        })
      );
    } catch {
      // Ignore storage quota errors in frontend-only mode
    }
  }, [
    profile,
    vehicle,
    checklist,
    notifications,
    hazardDrafts,
    savedJourneyDrafts,
    snowfallEnabled,
  ]);

  const updateProfile = (patch: Partial<UserProfile>) =>
    setProfile((prev) => ({ ...prev, ...patch }));

  const resetSession = () => {
    setProfile(DEFAULT_PROFILE);
  };

  const updateVehicle = (patch: Partial<VehicleProfileData>) =>
    setVehicle((prev) => ({ ...prev, ...patch }));

  const hasConfiguredVehicle = Boolean(
    vehicle.manufacturer.trim() || vehicle.model.trim() || vehicle.vehicleType.trim()
  );

  const toggleChecklistItem = (id: string) =>
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item))
    );

  const resetChecklist = () =>
    setChecklist((prev) => prev.map((item) => ({ ...item, checked: false })));

  const updateNotifications = (patch: Partial<NotificationSettings>) =>
    setNotifications((prev) => ({ ...prev, ...patch }));

  const addHazardDraft = (
    draft: Omit<LocalHazardDraft, 'id' | 'createdAt' | 'status'>
  ) => {
    const next: LocalHazardDraft = {
      ...draft,
      id: `draft-${Date.now()}`,
      createdAt: new Date().toLocaleString(),
      status: 'Local Draft (Not Published — Backend Required)',
    };
    setHazardDrafts((prev) => [next, ...prev]);
  };

  const removeHazardDraft = (id: string) =>
    setHazardDrafts((prev) => prev.filter((item) => item.id !== id));

  const addSavedJourneyDraft = (
    draft: Omit<LocalSavedJourneyDraft, 'id' | 'createdAt' | 'status'>
  ) => {
    const next: LocalSavedJourneyDraft = {
      ...draft,
      id: `journey-${Date.now()}`,
      createdAt: new Date().toLocaleString(),
      status: 'Saved Locally (Route Provider Not Connected)',
    };
    setSavedJourneyDrafts((prev) => [next, ...prev]);
  };

  const removeSavedJourneyDraft = (id: string) =>
    setSavedJourneyDrafts((prev) => prev.filter((item) => item.id !== id));

  return (
    <WinterWayContext.Provider
      value={{
        profile,
        updateProfile,
        resetSession,
        vehicle,
        updateVehicle,
        hasConfiguredVehicle,
        checklist,
        toggleChecklistItem,
        resetChecklist,
        notifications,
        updateNotifications,
        hazardDrafts,
        addHazardDraft,
        removeHazardDraft,
        savedJourneyDrafts,
        addSavedJourneyDraft,
        removeSavedJourneyDraft,
        globalSearch,
        setGlobalSearch,
        snowfallEnabled,
        setSnowfallEnabled,
      }}
    >
      {children}
    </WinterWayContext.Provider>
  );
};

export function useWinterWay(): WinterWayContextValue {
  const ctx = useContext(WinterWayContext);
  if (!ctx) {
    throw new Error('useWinterWay must be used within a WinterWayProvider');
  }
  return ctx;
}
