import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Navigate, Route, Routes } from "react-router-dom";
import { Suspense, lazy, useMemo } from "react";
import LoginPage from "@/pages/LoginPage";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { TeamKeyProvider } from "@/hooks/useTeamKey";

// Lazy-loaded pages — each becomes a separate chunk
const DashboardPage = lazy(() => import("@/pages/DashboardPage"));
const RequestsPage = lazy(() => import("@/pages/RequestsPage"));
const RequestDetailPage = lazy(() => import("@/pages/RequestDetailPage"));
const BackendsPage = lazy(() => import("@/pages/BackendsPage"));
const ProxySettingsPage = lazy(() => import("@/pages/ProxySettingsPage"));
const UsagePage = lazy(() => import("@/pages/UsagePage"));
const ConversationsPage = lazy(() => import("@/pages/ConversationsPage"));
const SkillsPage = lazy(() => import("@/pages/SkillsPage"));
const McpPage = lazy(() => import("@/pages/McpPage"));
const PromptsPage = lazy(() => import("@/pages/SharedLibraryPage"));
const LeaderboardPage = lazy(() => import("@/pages/LeaderboardPage"));
const HonorWallPage = lazy(() => import("@/pages/HonorWallPage"));
const TeamAnalyticsPage = lazy(() => import("@/pages/TeamAnalyticsPage"));
const ActivityFeedPage = lazy(() => import("@/pages/ActivityFeedPage"));

const queryClient = new QueryClient();

function PageFallback() {
  return (
    <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
      加载中...
    </div>
  );
}

function ProtectedArea(): React.ReactElement {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="requests" element={<RequestsPage />} />
        <Route path="requests/:requestId" element={<RequestDetailPage />} />
        <Route path="backends" element={<BackendsPage />} />
        <Route path="proxy-settings" element={<ProxySettingsPage />} />
        <Route path="usage" element={<UsagePage />} />
        <Route path="conversations" element={<ConversationsPage />} />
        <Route path="skills" element={<SkillsPage />} />
        <Route path="mcp" element={<McpPage />} />
        <Route path="prompts" element={<PromptsPage />} />
        <Route path="leaderboard" element={<LeaderboardPage />} />
        <Route path="honor" element={<HonorWallPage />} />
        <Route path="team-analytics" element={<TeamAnalyticsPage />} />
        <Route path="activity" element={<ActivityFeedPage />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}

function AppContent(): React.ReactElement {
  const { isLoading, isLoggedIn, userName, deviceId, login } = useAuth();

  const safeUserName = useMemo(() => userName ?? "Unknown User", [userName]);
  const safeDeviceId = useMemo(() => deviceId ?? "generating...", [deviceId]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">
        Loading FlowPilot...
      </div>
    );
  }

  if (!isLoggedIn) {
    return <LoginPage deviceId={safeDeviceId} onSubmit={login} />;
  }

  return (
    <Routes>
      <Route element={<AppLayout userName={safeUserName} />}>
        <Route path="/*" element={<ProtectedArea />} />
      </Route>
    </Routes>
  );
}

export default function App(): React.ReactElement {
  return (
    <QueryClientProvider client={queryClient}>
      <TeamKeyProvider>
        <AppContent />
      </TeamKeyProvider>
    </QueryClientProvider>
  );
}
