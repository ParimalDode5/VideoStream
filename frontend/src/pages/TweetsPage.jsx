import { useState } from "react"
import { Link } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  AlertCircle,
  Check,
  Heart,
  Loader2,
  MessageSquare,
  Pencil,
  Send,
  Trash2,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { toggleTweetLike } from "@/api/like.api"
import { getSubscribedChannels } from "@/api/subscription.api"
import { createTweet, deleteTweet, getUserTweets, updateTweet } from "@/api/tweet.api"
import { useCurrentUser } from "@/hooks/useAuth"
import { formatTimeAgo } from "@/lib/format"
import { getErrorMessage } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

export function TweetCard({ tweet, author, currentUserId, onUpdated }) {
  const [isEditing, setIsEditing] = useState(false)
  const [editText, setEditText] = useState(tweet.content || "")
  const [isLiked, setIsLiked] = useState(false)

  const updateMutation = useMutation({
    mutationFn: updateTweet,
    onSuccess: () => {
      setIsEditing(false)
      onUpdated?.()
      toast.success("Post updated")
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to update post")),
  })

  const deleteMutation = useMutation({
    mutationFn: deleteTweet,
    onSuccess: () => {
      onUpdated?.()
      toast.success("Post deleted")
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to delete post")),
  })

  const likeMutation = useMutation({
    mutationFn: () => toggleTweetLike(tweet._id),
    onSuccess: (res) => {
      setIsLiked(Boolean(res?.isLiked))
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to toggle like")),
  })

  const isOwner = currentUserId && tweet.owner === currentUserId

  const handleSave = (e) => {
    e.preventDefault()
    if (!editText.trim()) return
    updateMutation.mutate({ tweetId: tweet._id, new_content: editText.trim() })
  }

  return (
    <Card className="border-border/80">
      <CardContent className="flex items-start gap-3.5 p-4">
        <Link to={author?.username ? `/channel/${author.username}` : "#"} className="shrink-0">
          <Avatar className="h-10 w-10 border border-border">
            <AvatarImage src={author?.avatar} alt={author?.fullName} />
            <AvatarFallback>
              {author?.username?.slice(0, 2).toUpperCase() || "U"}
            </AvatarFallback>
          </Avatar>
        </Link>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Link
                to={author?.username ? `/channel/${author.username}` : "#"}
                className="font-semibold text-foreground hover:text-primary"
              >
                {author?.fullName || "Creator"}
              </Link>
              {author?.username && (
                <span className="text-muted-foreground">@{author.username}</span>
              )}
              <span className="text-muted-foreground">•</span>
              <span className="text-muted-foreground">{formatTimeAgo(tweet.createdAt)}</span>
            </div>

            {isOwner && !isEditing && (
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-foreground"
                  onClick={() => {
                    setEditText(tweet.content || "")
                    setIsEditing(true)
                  }}
                  aria-label="Edit post"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-destructive"
                  onClick={() => deleteMutation.mutate(tweet._id)}
                  disabled={deleteMutation.isPending}
                  aria-label="Delete post"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>

          {isEditing ? (
            <form onSubmit={handleSave} className="space-y-2">
              <textarea
                rows={3}
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                disabled={updateMutation.isPending}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                autoFocus
              />
              <div className="flex items-center gap-2">
                <Button
                  type="submit"
                  size="sm"
                  disabled={!editText.trim() || updateMutation.isPending}
                >
                  {updateMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  <span>Save</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsEditing(false)}
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Cancel</span>
                </Button>
              </div>
            </form>
          ) : (
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground/95">
              {tweet.content}
            </p>
          )}

          <div className="pt-1">
            <button
              type="button"
              onClick={() => likeMutation.mutate()}
              disabled={likeMutation.isPending}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                isLiked
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isLiked ? "fill-current" : ""}`} />
              <span>{isLiked ? "Liked" : "Like"}</span>
            </button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export function TweetsPage() {
  const { data: user } = useCurrentUser()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState("mine")
  const [content, setContent] = useState("")

  const {
    data: myTweets = [],
    isLoading: isMyLoading,
    isError: isMyError,
    error: myError,
    refetch: refetchMy,
  } = useQuery({
    queryKey: ["tweets", user?._id],
    queryFn: () => getUserTweets(user._id),
    enabled: Boolean(user?._id),
  })

  const {
    data: followingFeed = [],
    isLoading: isFollowingLoading,
    isError: isFollowingError,
    error: followingError,
    refetch: refetchFollowing,
  } = useQuery({
    queryKey: ["followingTweets", user?._id],
    queryFn: async () => {
      const subs = await getSubscribedChannels(user._id)
      const channels = subs.map((s) => s.channelDetails).filter(Boolean)
      const perChannel = await Promise.all(
        channels.map(async (ch) => {
          const tweets = await getUserTweets(ch._id).catch(() => [])
          return tweets.map((t) => ({ tweet: t, author: ch }))
        })
      )
      return perChannel
        .flat()
        .sort((a, b) => new Date(b.tweet.createdAt) - new Date(a.tweet.createdAt))
    },
    enabled: Boolean(user?._id && activeTab === "following"),
  })

  const createMutation = useMutation({
    mutationFn: createTweet,
    onSuccess: () => {
      setContent("")
      queryClient.invalidateQueries({ queryKey: ["tweets", user?._id] })
      toast.success("Post published")
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to publish post")),
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!content.trim()) return
    createMutation.mutate(content.trim())
  }

  const sortedMyTweets = [...myTweets].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  )

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <MessageSquare className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Community Tweets</h1>
          <p className="text-sm text-muted-foreground">
            Share updates and interact with creators you follow
          </p>
        </div>
      </div>

      {/* Composer */}
      <Card className="border-border/80">
        <CardContent className="p-4">
          <form onSubmit={handleSubmit} className="flex items-start gap-3">
            <Avatar className="mt-1 h-10 w-10 shrink-0 border border-border">
              <AvatarImage src={user?.avatar} alt={user?.fullName} />
              <AvatarFallback>
                {user?.username?.slice(0, 2).toUpperCase() || "U"}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 space-y-3">
              <textarea
                rows={3}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Share something with your subscribers..."
                disabled={createMutation.isPending}
                className="w-full resize-none rounded-xl border border-input bg-secondary/40 px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-background focus:outline-none"
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  size="sm"
                  disabled={!content.trim() || createMutation.isPending}
                >
                  {createMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span>Post</span>
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("mine")}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "mine"
              ? "bg-primary text-primary-foreground"
              : "bg-secondary text-secondary-foreground hover:bg-accent"
          }`}
        >
          Your Posts
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("following")}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "following"
              ? "bg-primary text-primary-foreground"
              : "bg-secondary text-secondary-foreground hover:bg-accent"
          }`}
        >
          From Subscriptions
        </button>
      </div>

      {/* Feed */}
      {activeTab === "mine" ? (
        isMyLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full rounded-xl" />
            ))}
          </div>
        ) : isMyError ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/5 py-10 text-center">
            <AlertCircle className="mb-2 h-8 w-8 text-destructive" />
            <p className="text-sm text-muted-foreground">
              {getErrorMessage(myError, "Could not load your posts.")}
            </p>
            <Button variant="secondary" size="sm" onClick={() => refetchMy()} className="mt-3">
              Retry
            </Button>
          </div>
        ) : sortedMyTweets.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card/40 py-14 text-center text-sm text-muted-foreground">
            You haven&apos;t posted any tweets yet. Write your first update above!
          </div>
        ) : (
          <div className="space-y-3">
            {sortedMyTweets.map((tweet) => (
              <TweetCard
                key={tweet._id}
                tweet={tweet}
                author={user}
                currentUserId={user?._id}
                onUpdated={() =>
                  queryClient.invalidateQueries({ queryKey: ["tweets", user?._id] })
                }
              />
            ))}
          </div>
        )
      ) : isFollowingLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      ) : isFollowingError ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/5 py-10 text-center">
          <AlertCircle className="mb-2 h-8 w-8 text-destructive" />
          <p className="text-sm text-muted-foreground">
            {getErrorMessage(followingError, "Could not load subscription posts.")}
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => refetchFollowing()}
            className="mt-3"
          >
            Retry
          </Button>
        </div>
      ) : followingFeed.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card/40 py-14 text-center text-sm text-muted-foreground">
          No community posts from your subscribed channels yet.
        </div>
      ) : (
        <div className="space-y-3">
          {followingFeed.map(({ tweet, author }) => (
            <TweetCard
              key={tweet._id}
              tweet={tweet}
              author={author}
              currentUserId={user?._id}
              onUpdated={() =>
                queryClient.invalidateQueries({ queryKey: ["followingTweets", user?._id] })
              }
            />
          ))}
        </div>
      )}
    </div>
  )
}
