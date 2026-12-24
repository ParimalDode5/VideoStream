import { Link } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { AlertCircle, Clock, RefreshCw } from "lucide-react"
import { getWatchHistory } from "@/api/auth.api"
import { getErrorMessage } from "@/lib/utils"
import { VideoCard } from "@/components/video/VideoCard"
import { VideoCardSkeleton } from "@/components/video/VideoCardSkeleton"
import { Button } from "@/components/ui/button"

export function WatchHistoryPage() {
  const {
    data: videos = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["watchHistory"],
    queryFn: getWatchHistory,
  })

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <Clock className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Watch History</h1>
          <p className="text-sm text-muted-foreground">
            {isLoading
              ? "Loading your watch history..."
              : `${videos.length} video${videos.length === 1 ? "" : "s"} watched`}
          </p>
        </div>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <VideoCardSkeleton key={i} />
          ))}
        </div>
      )}

      {!isLoading && isError && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/5 py-14 text-center">
          <AlertCircle className="mb-3 h-9 w-9 text-destructive" />
          <p className="text-sm text-muted-foreground">
            {getErrorMessage(error, "Could not load watch history.")}
          </p>
          <Button variant="secondary" size="sm" onClick={() => refetch()} className="mt-4">
            <RefreshCw className="h-4 w-4" />
            <span>Retry</span>
          </Button>
        </div>
      )}

      {!isLoading && !isError && videos.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card/50 py-16 text-center">
          <Clock className="mb-3 h-10 w-10 text-muted-foreground" />
          <h2 className="text-lg font-semibold">Your watch history is empty</h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Videos you watch on VideoStream will be listed here.
          </p>
          <Button asChild className="mt-5">
            <Link to="/">Browse Videos</Link>
          </Button>
        </div>
      )}

      {!isLoading && !isError && videos.length > 0 && (
        <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {videos.map((video) => (
            <VideoCard key={video._id} video={video} />
          ))}
        </div>
      )}
    </div>
  )
}
