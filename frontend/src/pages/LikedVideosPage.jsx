import { Link } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { AlertCircle, Heart, RefreshCw, ThumbsDown } from "lucide-react"
import { toast } from "sonner"
import { getLikedVideos, toggleVideoLike } from "@/api/like.api"
import { getErrorMessage } from "@/lib/utils"
import { VideoCard } from "@/components/video/VideoCard"
import { VideoCardSkeleton } from "@/components/video/VideoCardSkeleton"
import { Button } from "@/components/ui/button"

export function LikedVideosPage() {
  const queryClient = useQueryClient()

  const {
    data: likedItems = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["likedVideos"],
    queryFn: getLikedVideos,
  })

  const videos = likedItems.map((item) => item?.videosDetails).filter((v) => v && v._id)

  const unlikeMutation = useMutation({
    mutationFn: toggleVideoLike,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["likedVideos"] })
      toast.success("Removed from liked videos")
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to update like")),
  })

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <Heart className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Liked Videos</h1>
          <p className="text-sm text-muted-foreground">
            {isLoading
              ? "Loading your liked videos..."
              : `${videos.length} video${videos.length === 1 ? "" : "s"} you liked`}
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
            {getErrorMessage(error, "Could not load liked videos.")}
          </p>
          <Button variant="secondary" size="sm" onClick={() => refetch()} className="mt-4">
            <RefreshCw className="h-4 w-4" />
            <span>Retry</span>
          </Button>
        </div>
      )}

      {!isLoading && !isError && videos.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card/50 py-16 text-center">
          <Heart className="mb-3 h-10 w-10 text-muted-foreground" />
          <h2 className="text-lg font-semibold">No liked videos yet</h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Videos you like while watching will appear here for easy access.
          </p>
          <Button asChild className="mt-5">
            <Link to="/">Explore Videos</Link>
          </Button>
        </div>
      )}

      {!isLoading && !isError && videos.length > 0 && (
        <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {videos.map((video) => (
            <div key={video._id} className="group relative flex flex-col gap-2">
              <VideoCard video={video} />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => unlikeMutation.mutate(video._id)}
                disabled={unlikeMutation.isPending}
                className="w-fit text-xs text-muted-foreground hover:text-destructive"
              >
                <ThumbsDown className="h-3.5 w-3.5" />
                <span>Remove like</span>
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
