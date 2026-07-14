import { Outlet, useLocation } from "react-router-dom";
import BottomNavigation from "@/widgets/bottom-navigation/BottomNavigation";

export default function AppLayout() {
  const location = useLocation();
  const isOnboarding = location.pathname === "/onboarding";

  // Onboarding has its own full-screen layout
  if (isOnboarding) {
    return <Outlet />;
  }

  return (
    <div className="min-h-screen bg-surface flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-white flex flex-col relative">
        <main className="flex-1 px-6 pt-4">
          <Outlet />
        </main>
        <BottomNavigation />
      </div>
    </div>
  );
}