import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  AlertCircle,
  Bell,
  BellOff,
  Camera,
  Film,
  ImagePlus,
  LayoutDashboard,
  Loader2,
  MessageSquare,
  Upload,
} from "lucide-react"
import { toast } from "sonner"
import { updateUserAvatar, updateUserCoverImage } from "@/api/auth.api"
import { toggleSubscription } from "@/api/subscription.api"
import { getUserTweets } from "@/api/tweet.api"
import { getAllVideos, getChannelProfile } from "@/api/video.api"
import { CURRENT_USER_QUERY_KEY, useCurrentUser } from "@/hooks/useAuth"
import { getErrorMessage } from "@/lib/utils"
import { VideoCard } from "@/components/video/VideoCard"
import { VideoCardSkeleton } from "@/components/video/VideoCardSkeleton"
import { TweetCard } from "@/pages/TweetsPage"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

export function ChannelProfilePage() {
  const { username } = useParams()
  const { data: currentUser } = useCurrentUser()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState("videos")

  const {
    data: channel,
    isLoading: isChannelLoading,
    isError: isChannelError,
    error: channelError,
  } = useQuery({
    queryKey: ["channelProfile", username],
    queryFn: () => getChannelProfile(username),
    enabled: Boolean(username),
  })

  const {
    data: videos = [],
    isLoading: isVideosLoading,
  } = useQuery({
    queryKey: ["channelVideos", channel?._id],
    queryFn: () => getAllVideos({ userId: channel._id, limit: 24 }),
    enabled: Boolean(channel?._id),
  })

  const {
    data: tweets = [],
    isLoading: isTweetsLoading,
  } = useQuery({
    queryKey: ["tweets", channel?._id],
    queryFn: () => getUserTweets(channel._id),
    enabled: Boolean(channel?._id && activeTab === "tweets"),
  })

  const subscribeMutation = useMutation({
    mutationFn: () => toggleSubscription(channel._id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["channelProfile", username] })
      queryClient.invalidateQueries({ queryKey: ["subscribedChannels"] })
      toast.success(
        channel?.isSubscribed ? "Unsubscribed from channel" : "Subscribed to channel"
      )
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to update subscription"))
    },
  })

  const avatarMutation = useMutation({
    mutationFn: updateUserAvatar,
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(CURRENT_USER_QUERY_KEY, updatedUser)
      queryClient.invalidateQueries({ queryKey: ["channelProfile", username] })
      toast.success("Avatar updated")
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to update avatar"))
    },
  })

  const coverMutation = useMutation({
    mutationFn: updateUserCoverImage,
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(CURRENT_USER_QUERY_KEY, updatedUser)
      queryClient.invalidateQueries({ queryKey: ["channelProfile", username] })
      toast.success("Cover image updated")
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to update cover image"))
    },
  })

  const handleAvatarFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const formData = new FormData()
    formData.append("avatar", file)
    avatarMutation.mutate(formData)
  }

  const handleCoverFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const formData = new FormData()
    formData.append("coverImage", file)
    coverMutation.mutate(formData)
  }

  if (isChannelLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <Skeleton className="h-44 w-full rounded-2xl sm:h-56" />
        <div className="flex items-center gap-4 px-2">
          <Skeleton className="h-20 w-20 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-36" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <VideoCardSkeleton key={i} />
          ))}
        </div>
      </div>
    )
  }

  if (isChannelError || !channel) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-16 text-center">
        <AlertCircle className="mb-3 h-10 w-10 text-destructive" />
        <h2 className="text-lg font-semibold">Channel not found</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {getErrorMessage(channelError, `Could not find channel @${username}.`)}
        </p>
        <Button asChild variant="secondary" className="mt-5">
          <Link to="/">Back to Home</Link>
        </Button>
      </div>
    )
  }

  const isOwnChannel = currentUser?._id === channel._id
  const isSubscribed = Boolean(channel.isSubscribed)

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Cover Banner */}
      <div className="relative h-40 w-full overflow-hidden rounded-2xl border border-border bg-gradient-to-r from-secondary via-card to-primary/20 sm:h-56">
        {channel.coverImage ? (
          <img
            src={channel.coverImage}
            alt={`${channel.fullName} cover`}
            className="h-full w-full object-cover"
          />
        ) : null}

        {isOwnChannel && (
          <label
            htmlFor="channel-cover-input"
            className="absolute bottom-3 right-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-black/75 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-xs transition hover:bg-black"
          >
            {coverMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ImagePlus className="h-3.5 w-3.5" />
            )}
            <span>{coverMutation.isPending ? "Updating..." : "Edit Cover"}</span>
            <input
              id="channel-cover-input"
              type="file"
              accept="image/*"
              onChange={handleCoverFile}
              disabled={coverMutation.isPending}
              className="hidden"
            />
          </label>
        )}
      </div>

      {/* Channel Header */}
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Avatar className="h-20 w-20 border-2 border-border sm:h-24 sm:w-24">
              <AvatarImage src={channel.avatar} alt={channel.fullName} />
              <AvatarFallback className="text-lg">
                {channel.username?.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>

            {isOwnChannel && (
              <label
                htmlFor="channel-avatar-input"
                className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-foreground shadow-md transition hover:bg-primary hover:text-primary-foreground"
                title="Update avatar"
              >
                {avatarMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Camera className="h-3.5 w-3.5" />
                )}
                <input
                  id="channel-avatar-input"
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarFile}
                  disabled={avatarMutation.isPending}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">{channel.fullName}</h1>
            <p className="text-sm text-muted-foreground">@{channel.username}</p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>
                <strong className="text-foreground">{channel.subscribersCount ?? 0}</strong>{" "}
                subscribers
              </span>
              <span aria-hidden="true">•</span>
              <span>
                <strong className="text-foreground">
                  {channel.channelsSubscribedToCount ?? 0}
                </strong>{" "}
                subscribed
              </span>
              <span aria-hidden="true">•</span>
              <span>
                <strong className="text-foreground">{videos.length}</strong> videos
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isOwnChannel ? (
            <>
              <Button asChild variant="secondary">
                <Link to="/dashboard">
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Creator Studio</span>
                </Link>
              </Button>
              <Button asChild>
                <Link to="/upload">
                  <Upload className="h-4 w-4" />
                  <span>Upload Video</span>
                </Link>
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant={isSubscribed ? "secondary" : "default"}
              onClick={() => subscribeMutation.mutate()}
              disabled={subscribeMutation.isPending}
              className="rounded-full"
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
      </div>

      {/* Channel Tabs & Content */}
      <section className="space-y-5">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <button
            type="button"
            onClick={() => setActiveTab("videos")}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === "videos"
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-accent"
            }`}
          >
            <Film className="h-3.5 w-3.5" />
            <span>Videos</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("tweets")}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === "tweets"
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-accent"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Tweets</span>
          </button>
        </div>

        {activeTab === "videos" ? (
          isVideosLoading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <VideoCardSkeleton key={i} />
              ))}
            </div>
          ) : videos.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card/40 py-14 text-center">
              <Film className="mb-3 h-9 w-9 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                This channel hasn&apos;t published any videos yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {videos.map((video) => (
                <VideoCard key={video._id} video={video} />
              ))}
            </div>
          )
        ) : isTweetsLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-xl" />
            ))}
          </div>
        ) : tweets.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card/40 py-14 text-center">
            <MessageSquare className="mb-3 h-9 w-9 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              This channel hasn&apos;t posted any tweets yet.
            </p>
          </div>
        ) : (
          <div className="max-w-3xl space-y-3">
            {[...tweets]
              .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
              .map((tweet) => (
                <TweetCard
                  key={tweet._id}
                  tweet={tweet}
                  author={channel}
                  currentUserId={currentUser?._id}
                  onUpdated={() =>
                    queryClient.invalidateQueries({ queryKey: ["tweets", channel._id] })
                  }
                />
              ))}
          </div>
        )}
      </section>
    </div>
  )
}
