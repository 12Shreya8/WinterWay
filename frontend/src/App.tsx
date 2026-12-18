import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { WinterWayProvider } from './context/WinterWayContext';
import { HomePage } from './pages/HomePage';
import { ForgotPasswordPage, SignInPage, SignUpPage } from './pages/AuthPages';
import { AppLayout } from './components/layout/AppLayout';
import { DashboardPage } from './pages/DashboardPage';
import {
  AlternativeRoutesPage,
  PlanJourneyPage,
  RouteMapPage,
  SavedJourneysPage,
} from './pages/JourneyPlannerPages';
import {
  CombinedAssessmentPage,
  FogModePage,
  LiveWeatherPage,
  SnowModePage,
  WeatherAlertsPage,
} from './pages/WinterIntelligencePages';
import {
  VehicleCompatibilityPage,
  VehicleProfilePage,
  WinterChecklistPage,
} from './pages/MyVehiclePages';
import {
  CommunityHazardMapPage,
  MySubmittedReportsPage,
  RecentHazardReportsPage,
  ReportHazardPage,
} from './pages/WinterWatchPages';
import { HistoryPage } from './pages/HistoryPage';
import { EmergencyPage } from './pages/EmergencyPage';
import {
  AboutWinterWayPage,
  EditProfilePage,
  HelpSupportPage,
  MyAccountPage,
  NotificationPreferencesPage,
} from './pages/SettingsPages';

export const App: React.FC = () => {
  return (
    <WinterWayProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Landing & Authentication Screens */}
          <Route path="/" element={<Navigate to="/signin" replace />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/signin" element={<SignInPage />} />
          <Route path="/signup" element={<SignUpPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* Authenticated App Shell */}
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />

            {/* Journey Planner */}
            <Route
              path="/journey-planner"
              element={<Navigate to="/journey-planner/plan" replace />}
            />
            <Route path="/journey-planner/plan" element={<PlanJourneyPage />} />
            <Route path="/journey-planner/map" element={<RouteMapPage />} />
            <Route
              path="/journey-planner/alternatives"
              element={<AlternativeRoutesPage />}
            />
            <Route path="/journey-planner/saved" element={<SavedJourneysPage />} />

            {/* Winter Intelligence */}
            <Route
              path="/winter-intelligence"
              element={<Navigate to="/winter-intelligence/fog" replace />}
            />
            <Route path="/winter-intelligence/fog" element={<FogModePage />} />
            <Route path="/winter-intelligence/snow" element={<SnowModePage />} />
            <Route
              path="/winter-intelligence/combined"
              element={<CombinedAssessmentPage />}
            />
            <Route
              path="/winter-intelligence/weather"
              element={<LiveWeatherPage />}
            />
            <Route
              path="/winter-intelligence/alerts"
              element={<WeatherAlertsPage />}
            />

            {/* My Vehicle */}
            <Route
              path="/vehicle"
              element={<Navigate to="/vehicle/profile" replace />}
            />
            <Route path="/vehicle/profile" element={<VehicleProfilePage />} />
            <Route
              path="/vehicle/compatibility"
              element={<VehicleCompatibilityPage />}
            />
            <Route path="/vehicle/checklist" element={<WinterChecklistPage />} />

            {/* WinterWatch */}
            <Route
              path="/winterwatch"
              element={<Navigate to="/winterwatch/map" replace />}
            />
            <Route path="/winterwatch/map" element={<CommunityHazardMapPage />} />
            <Route path="/winterwatch/report" element={<ReportHazardPage />} />
            <Route
              path="/winterwatch/recent"
              element={<RecentHazardReportsPage />}
            />
            <Route
              path="/winterwatch/my-reports"
              element={<MySubmittedReportsPage />}
            />

            {/* History & Emergency */}
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/emergency" element={<EmergencyPage />} />

            {/* Settings & Profile */}
            <Route
              path="/settings"
              element={<Navigate to="/settings/account" replace />}
            />
            <Route path="/settings/account" element={<MyAccountPage />} />
            <Route path="/settings/profile" element={<EditProfilePage />} />
            <Route
              path="/settings/notifications"
              element={<NotificationPreferencesPage />}
            />
            <Route path="/settings/help" element={<HelpSupportPage />} />
            <Route path="/settings/about" element={<AboutWinterWayPage />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </BrowserRouter>
    </WinterWayProvider>
  );
};

export default App;
