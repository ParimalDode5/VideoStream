import { Link, useParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { AlertCircle, ArrowLeft, Film, ListVideo, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { getPlaylistById, removeVideoFromPlaylist } from "@/api/playlist.api"
import { getVideoById } from "@/api/video.api"
import { useCurrentUser } from "@/hooks/useAuth"
import { formatDuration, formatTimeAgo, formatViews } from "@/lib/format"
import { getErrorMessage } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

export function PlaylistDetailPage() {
  const { playlistId } = useParams()
  const { data: currentUser } = useCurrentUser()
  const queryClient = useQueryClient()

  const {
    data: playlist,
    isLoading: isPlaylistLoading,
    isError: isPlaylistError,
    error: playlistError,
  } = useQuery({
    queryKey: ["playlist", playlistId],
    queryFn: () => getPlaylistById(playlistId),
    enabled: Boolean(playlistId),
  })

  const videoIds = playlist?.videos || []

  const { data: videos = [], isLoading: isVideosLoading } = useQuery({
    queryKey: ["playlistVideos", playlistId, videoIds],
    queryFn: async () => {
      const results = await Promise.all(
        videoIds.map((id) => getVideoById(id).catch(() => null))
      )
      return results.filter(Boolean)
    },
    enabled: Boolean(playlist) && videoIds.length > 0,
  })

  const removeMutation = useMutation({
    mutationFn: (videoId) => removeVideoFromPlaylist({ playlistId, videoId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["playlist", playlistId] })
      queryClient.invalidateQueries({ queryKey: ["playlists"] })
      toast.success("Video removed from playlist")
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to remove video")),
  })

  if (isPlaylistLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80" />
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  if (isPlaylistError || !playlist) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/5 py-16 text-center">
        <AlertCircle className="mb-3 h-10 w-10 text-destructive" />
        <h2 className="text-lg font-semibold">Playlist not found</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {getErrorMessage(playlistError, "Could not load this playlist.")}
        </p>
        <Button asChild variant="secondary" className="mt-5">
          <Link to="/playlists">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Playlists</span>
          </Link>
        </Button>
      </div>
    )
  }

  const isOwner = currentUser?._id === playlist.owner

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 border-b border-border pb-6">
        <Link
          to="/playlists"
          className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All Playlists</span>
        </Link>

        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <ListVideo className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">{playlist.name}</h1>
            <p className="text-sm text-muted-foreground">{playlist.description}</p>
            <p className="text-xs text-muted-foreground">
              {videoIds.length} video{videoIds.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
      </div>

      {isVideosLoading && videoIds.length > 0 ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : videos.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card/40 py-16 text-center">
          <Film className="mb-3 h-10 w-10 text-muted-foreground" />
          <h2 className="text-base font-semibold">This playlist has no videos</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Open any video and click &ldquo;Save&rdquo; to add it to this playlist.
          </p>
          <Button asChild variant="secondary" className="mt-4">
            <Link to="/">Browse Videos</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {videos.map((video, index) => (
            <div
              key={video._id}
              className="flex items-center justify-between gap-4 rounded-xl border border-border/70 bg-card/70 p-3 transition-colors hover:border-border"
            >
              <Link
                to={`/watch/${video._id}`}
                className="flex min-w-0 flex-1 items-center gap-3.5"
              >
                <span className="w-5 text-center text-xs font-medium text-muted-foreground">
                  {index + 1}
                </span>
                <div className="relative aspect-video w-36 shrink-0 overflow-hidden rounded-lg border border-border bg-secondary">
                  <img
                    src={video.thumbnail}
                    alt={video.title}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.5 text-[10px] font-semibold text-white">
                    {formatDuration(video.duration)}
                  </span>
                </div>
                <div className="min-w-0 space-y-1">
                  <h3 className="line-clamp-1 font-semibold text-foreground hover:text-primary">
                    {video.title}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {formatViews(video.views)} • {formatTimeAgo(video.createdAt)}
                  </p>
                </div>
              </Link>

              {isOwner && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeMutation.mutate(video._id)}
                  disabled={removeMutation.isPending}
                  className="shrink-0 text-muted-foreground hover:text-destructive"
                  aria-label="Remove from playlist"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
