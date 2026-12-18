import {
  Car,
  CloudSun,
  Compass,
  History,
  Home,
  LayoutDashboard,
  Radio,
  Settings,
  ShieldAlert,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface NavSubItem {
  label: string;
  to: string;
}

export interface NavItemConfig {
  id: string;
  label: string;
  icon: LucideIcon;
  to?: string;
  basePath?: string;
  children?: NavSubItem[];
}

export const SIDEBAR_NAV: NavItemConfig[] = [
  {
    id: 'home',
    label: 'Home',
    icon: Home,
    to: '/home',
  },
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    to: '/dashboard',
  },
  {
    id: 'journey-planner',
    label: 'Journey Planner',
    icon: Compass,
    basePath: '/journey-planner',
    children: [
      { label: 'Plan a Journey', to: '/journey-planner/plan' },
      { label: 'Route Map & Risk Assessment', to: '/journey-planner/map' },
      { label: 'Alternative Routes', to: '/journey-planner/alternatives' },
      { label: 'Saved Journeys', to: '/journey-planner/saved' },
    ],
  },
  {
    id: 'winter-intelligence',
    label: 'Winter Intelligence',
    icon: CloudSun,
    basePath: '/winter-intelligence',
    children: [
      { label: 'Fog Mode', to: '/winter-intelligence/fog' },
      { label: 'Snow Mode', to: '/winter-intelligence/snow' },
      { label: 'Combined Winter Assessment', to: '/winter-intelligence/combined' },
      { label: 'Live Weather Dashboard', to: '/winter-intelligence/weather' },
      { label: 'Weather Alerts', to: '/winter-intelligence/alerts' },
    ],
  },
  {
    id: 'my-vehicle',
    label: 'My Vehicle',
    icon: Car,
    basePath: '/vehicle',
    children: [
      { label: 'Vehicle Profile', to: '/vehicle/profile' },
      { label: 'Vehicle Compatibility', to: '/vehicle/compatibility' },
      { label: 'Winter Readiness Checklist', to: '/vehicle/checklist' },
    ],
  },
  {
    id: 'winterwatch',
    label: 'WinterWatch',
    icon: Radio,
    basePath: '/winterwatch',
    children: [
      { label: 'Community Hazard Map', to: '/winterwatch/map' },
      { label: 'Report a Hazard', to: '/winterwatch/report' },
      { label: 'Recent Hazard Reports', to: '/winterwatch/recent' },
      { label: 'My Submitted Reports', to: '/winterwatch/my-reports' },
    ],
  },
  {
    id: 'history',
    label: 'History',
    icon: History,
    to: '/history',
  },
  {
    id: 'emergency',
    label: 'Emergency Assistance',
    icon: ShieldAlert,
    to: '/emergency',
  },
  {
    id: 'settings',
    label: 'Settings & Profile',
    icon: Settings,
    basePath: '/settings',
    children: [
      { label: 'My Account', to: '/settings/account' },
      { label: 'Edit Profile', to: '/settings/profile' },
      { label: 'Notification Preferences', to: '/settings/notifications' },
      { label: 'Help & Support', to: '/settings/help' },
      { label: 'About WinterWay', to: '/settings/about' },
    ],
  },
];

export interface SearchableRoute {
  label: string;
  section: string;
  to: string;
}

export const ALL_SEARCHABLE_ROUTES: SearchableRoute[] = SIDEBAR_NAV.flatMap((item) => {
  if (item.children) {
    return item.children.map((sub) => ({
      label: sub.label,
      section: item.label,
      to: sub.to,
    }));
  }
  return item.to
    ? [{ label: item.label, section: 'Main', to: item.to }]
    : [];
});
