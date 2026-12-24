import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { Toaster } from "sonner"
import { ProtectedRoute } from "@/components/auth/ProtectedRoute"
import { PublicOnlyRoute } from "@/components/auth/PublicOnlyRoute"
import { AppLayout } from "@/components/layout/AppLayout"
import { LoginPage } from "@/pages/auth/LoginPage"
import { RegisterPage } from "@/pages/auth/RegisterPage"
import { HomePage } from "@/pages/HomePage"
import { VideoPlayerPage } from "@/pages/VideoPlayerPage"
import { SubscriptionsPage } from "@/pages/SubscriptionsPage"
import { UploadVideoPage } from "@/pages/UploadVideoPage"
import { CreatorDashboardPage } from "@/pages/CreatorDashboardPage"
import { ChannelProfilePage } from "@/pages/ChannelProfilePage"
import { PlaylistsPage } from "@/pages/PlaylistsPage"
import { PlaylistDetailPage } from "@/pages/PlaylistDetailPage"
import { LikedVideosPage } from "@/pages/LikedVideosPage"
import { WatchHistoryPage } from "@/pages/WatchHistoryPage"
import { TweetsPage } from "@/pages/TweetsPage"

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public auth routes */}
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          {/* Protected application routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/subscriptions" element={<SubscriptionsPage />} />
              <Route path="/watch/:videoId" element={<VideoPlayerPage />} />
              <Route path="/upload" element={<UploadVideoPage />} />
              <Route path="/dashboard" element={<CreatorDashboardPage />} />
              <Route path="/channel/:username" element={<ChannelProfilePage />} />
              <Route path="/playlists" element={<PlaylistsPage />} />
              <Route path="/playlists/:playlistId" element={<PlaylistDetailPage />} />
              <Route path="/liked-videos" element={<LikedVideosPage />} />
              <Route path="/history" element={<WatchHistoryPage />} />
              <Route path="/tweets" element={<TweetsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>

      <Toaster
        theme="dark"
        position="bottom-right"
        richColors
        closeButton
      />
    </QueryClientProvider>
  )
}
