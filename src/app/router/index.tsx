import { createBrowserRouter, Navigate } from "react-router-dom";

import AppLayout from "@/widgets/layout/AppLayout";

import TodayPage from "@/pages/today/TodayPage";
import HistoryPage from "@/pages/history/HistoryPage";
import SettingsPage from "@/pages/settings/SettingsPage";
import OnboardingPage from "@/pages/onboarding/OnboardingPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      {
        index: true,
        element: <Navigate to="/today" replace />,
      },
      {
        path: "today",
        element: <TodayPage />,
      },
      {
        path: "history",
        element: <HistoryPage />,
      },
      {
        path: "settings",
        element: <SettingsPage />,
      },
    ],
  },
  {
    path: "/onboarding",
    element: <OnboardingPage />,
  },
]);