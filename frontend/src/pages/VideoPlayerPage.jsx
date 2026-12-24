import { useRef, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  BellOff,
  ChevronDown,
  ChevronUp,
  ListPlus,
  Loader2,
  ThumbsUp,
} from "lucide-react"
import { toast } from "sonner"
import {
  getAllVideos,
  getChannelProfile,
  getVideoById,
  registerVideoView,
} from "@/api/video.api"
import { getLikedVideos, toggleVideoLike } from "@/api/like.api"
import { toggleSubscription } from "@/api/subscription.api"
import { useCurrentUser } from "@/hooks/useAuth"
import { formatDuration, formatTimeAgo, formatViews, normalizeOwner } from "@/lib/format"
import { getErrorMessage } from "@/lib/utils"
import { CommentsSection } from "@/components/video/CommentsSection"
import { SaveToPlaylistDialog } from "@/components/video/SaveToPlaylistDialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

export function VideoPlayerPage() {
  const { videoId } = useParams()
  const { data: currentUser } = useCurrentUser()
  const queryClient = useQueryClient()
  const [descExpanded, setDescExpanded] = useState(false)
  const [saveDialogOpen, setSaveDialogOpen] = useState(false)
  const hasRegisteredViewRef = useRef(null)

  // 1. Fetch video details
  const {
    data: video,
    isLoading: isVideoLoading,
    isError: isVideoError,
    error: videoError,
  } = useQuery({
    queryKey: ["video", videoId],
    queryFn: () => getVideoById(videoId),
    enabled: Boolean(videoId),
  })

  // 2. Fetch owner details via owner's published videos list (since getVideoById returns owner as ObjectId)
  const { data: ownerVideos = [] } = useQuery({
    queryKey: ["ownerLookup", video?.owner],
    queryFn: () => getAllVideos({ userId: video.owner, limit: 1 }),
    enabled: Boolean(video?.owner),
  })

  const ownerFromVideo = normalizeOwner(ownerVideos[0]?.owner)

  // 3. Fetch full channel profile (subscribersCount, isSubscribed) once we have username
  const { data: channelProfile } = useQuery({
    queryKey: ["channelProfile", ownerFromVideo?.username],
    queryFn: () => getChannelProfile(ownerFromVideo.username),
    enabled: Boolean(ownerFromVideo?.username),
  })

  // 4. Check if current user has liked this video
  const { data: likedVideos = [] } = useQuery({
    queryKey: ["likedVideos"],
    queryFn: getLikedVideos,
  })

  const isLiked =
    typeof video?.isLiked === "boolean"
      ? video.isLiked
      : likedVideos.some((item) => item?.videosDetails?._id === videoId)
  const likesCount = video?.likesCount ?? 0

  // 5. Related / Up Next videos
  const { data: relatedVideos = [], isLoading: isRelatedLoading } = useQuery({
    queryKey: ["videos", { relatedTo: videoId }],
    queryFn: () => getAllVideos({ limit: 12 }),
  })

  const upNext = relatedVideos.filter((v) => v._id !== videoId).slice(0, 8)

  // Register video view once per playback session (pause/resume will not re-trigger)
  const registerViewMutation = useMutation({
    mutationFn: () => registerVideoView(videoId),
    onSuccess: (res) => {
      if (typeof res?.views === "number") {
        queryClient.setQueryData(["video", videoId], (old) =>
          old ? { ...old, views: res.views } : old
        )
      }
      queryClient.invalidateQueries({ queryKey: ["videos"] })
      queryClient.invalidateQueries({ queryKey: ["watchHistory"] })
    },
  })

  const handleVideoPlay = () => {
    if (!videoId || hasRegisteredViewRef.current === videoId) return
    hasRegisteredViewRef.current = videoId
    registerViewMutation.mutate()
  }

  // Toggle video like
  const likeMutation = useMutation({
    mutationFn: () => toggleVideoLike(videoId),
    onSuccess: (res) => {
      queryClient.setQueryData(["video", videoId], (old) =>
        old
          ? {
              ...old,
              isLiked: Boolean(res?.isLiked),
              likesCount:
                typeof res?.likesCount === "number"
                  ? res.likesCount
                  : old.likesCount,
            }
          : old
      )
      queryClient.invalidateQueries({ queryKey: ["likedVideos"] })
      queryClient.invalidateQueries({ queryKey: ["videos"] })
      toast.success(res?.isLiked ? "Added to liked videos" : "Removed from liked videos")
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Could not update like status"))
    },
  })

  // Toggle channel subscription
  const subscribeMutation = useMutation({
    mutationFn: () => toggleSubscription(video.owner),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["channelProfile", ownerFromVideo?.username],
      })
      queryClient.invalidateQueries({ queryKey: ["subscribedChannels"] })
      toast.success(
        channelProfile?.isSubscribed ? "Unsubscribed from channel" : "Subscribed to channel"
      )
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Could not update subscription"))
    },
  })

  if (isVideoLoading) {
    return (
      <div className="mx-auto grid max-w-[1440px] gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Skeleton className="aspect-video w-full rounded-2xl" />
          <Skeleton className="h-7 w-3/4" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
            <Skeleton className="h-9 w-28 rounded-full" />
          </div>
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex gap-3">
              <Skeleton className="aspect-video w-40 shrink-0 rounded-lg" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (isVideoError || !video) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-16 text-center">
        <AlertCircle className="mb-3 h-10 w-10 text-destructive" />
        <h2 className="text-lg font-semibold">Video unavailable</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {getErrorMessage(videoError, "This video could not be found or loaded.")}
        </p>
        <Button asChild variant="secondary" className="mt-5">
          <Link to="/">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </Link>
        </Button>
      </div>
    )
  }

  const channel = channelProfile || ownerFromVideo
  const isOwnVideo = currentUser?._id && video.owner === currentUser._id
  const isSubscribed = Boolean(channelProfile?.isSubscribed)

  return (
    <div className="mx-auto grid max-w-[1440px] gap-6 lg:grid-cols-3">
      {/* Main Player & Details */}
      <div className="min-w-0 space-y-4 lg:col-span-2">
        <div className="overflow-hidden rounded-2xl border border-border bg-black shadow-2xl">
          <video
            key={video._id}
            src={video.videoFile}
            poster={video.thumbnail}
            controls
            autoPlay
            playsInline
            onPlay={handleVideoPlay}
            className="aspect-video w-full bg-black object-contain"
          />
        </div>

        <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {video.title}
        </h1>

        {/* Channel & Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <Link to={channel?.username ? `/channel/${channel.username}` : "#"}>
              <Avatar className="h-11 w-11 border border-border">
                <AvatarImage src={channel?.avatar} alt={channel?.fullName} />
                <AvatarFallback>
                  {channel?.username?.slice(0, 2).toUpperCase() || "CH"}
                </AvatarFallback>
              </Avatar>
            </Link>

            <div>
              <Link
                to={channel?.username ? `/channel/${channel.username}` : "#"}
                className="font-semibold text-foreground hover:text-primary"
              >
                {channel?.fullName || "Creator"}
              </Link>
              <p className="text-xs text-muted-foreground">
                {channelProfile
                  ? `${channelProfile.subscribersCount ?? 0} subscriber${
                      channelProfile.subscribersCount === 1 ? "" : "s"
                    }`
                  : channel?.username
                    ? `@${channel.username}`
                    : ""}
              </p>
            </div>

            {!isOwnVideo && video.owner && (
              <Button
                type="button"
                variant={isSubscribed ? "secondary" : "default"}
                size="sm"
                onClick={() => subscribeMutation.mutate()}
                disabled={subscribeMutation.isPending}
                className="ml-2 rounded-full"
              >
                {subscribeMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : isSubscribed ? (
                  <BellOff className="h-4 w-4" />
                ) : (
                  <Bell className="h-4 w-4" />
                )}
                <span>{isSubscribed ? "Subscribed" : "Subscribe"}</span>
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={isLiked ? "default" : "secondary"}
              size="sm"
              onClick={() => likeMutation.mutate()}
              disabled={likeMutation.isPending}
              className="rounded-full"
            >
              {likeMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ThumbsUp className={`h-4 w-4 ${isLiked ? "fill-current" : ""}`} />
              )}
              <span>{likesCount.toLocaleString()}</span>
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setSaveDialogOpen(true)}
              className="rounded-full"
            >
              <ListPlus className="h-4 w-4" />
              <span>Save</span>
            </Button>
          </div>
        </div>

        <SaveToPlaylistDialog
          videoId={video._id}
          open={saveDialogOpen}
          onOpenChange={setSaveDialogOpen}
        />

        {/* Description Box */}
        <div className="rounded-xl border border-border/70 bg-card p-4">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-foreground">
            <span>{formatViews(video.views)}</span>
            <span aria-hidden="true">•</span>
            <span>{formatTimeAgo(video.createdAt)}</span>
            {video.duration ? (
              <>
                <span aria-hidden="true">•</span>
                <span>{formatDuration(video.duration)}</span>
              </>
            ) : null}
          </div>
          <p
            className={`whitespace-pre-wrap text-sm text-muted-foreground ${
              descExpanded ? "" : "line-clamp-3"
            }`}
          >
            {video.description || "No description provided."}
          </p>
          {video.description && video.description.length > 140 && (
            <button
              type="button"
              onClick={() => setDescExpanded((prev) => !prev)}
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-foreground hover:text-primary cursor-pointer"
            >
              {descExpanded ? (
                <>
                  <span>Show less</span>
                  <ChevronUp className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  <span>Show more</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          )}
        </div>

        {/* Comments */}
        <CommentsSection videoId={video._id} commentsCount={video.commentsCount ?? 0} />
      </div>

      {/* Up Next Sidebar */}
      <aside className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Up Next
        </h2>

        {isRelatedLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="aspect-video w-40 shrink-0 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : upNext.length === 0 ? (
          <p className="rounded-xl border border-border/60 bg-card/40 p-4 text-xs text-muted-foreground">
            No other videos available yet.
          </p>
        ) : (
          <div className="space-y-3">
            {upNext.map((item) => {
              const itemOwner = normalizeOwner(item.owner)
              return (
                <Link
                  key={item._id}
                  to={`/watch/${item._id}`}
                  className="group flex gap-3 rounded-xl p-1.5 transition-colors hover:bg-accent/50"
                >
                  <div className="relative aspect-video w-40 shrink-0 overflow-hidden rounded-lg border border-border/60 bg-secondary">
                    <img
                      src={item.thumbnail}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.5 text-[10px] font-semibold text-white">
                      {formatDuration(item.duration)}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-foreground group-hover:text-primary">
                      {item.title}
                    </h3>
                    {itemOwner && (
                      <p className="truncate text-xs text-muted-foreground">
                        {itemOwner.fullName || `@${itemOwner.username}`}
                      </p>
                    )}
                    <p className="text-[11px] text-muted-foreground">
                      {formatViews(item.views)} • {formatTimeAgo(item.createdAt)}
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </aside>
    </div>
  )
}
