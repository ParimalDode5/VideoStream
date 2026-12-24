import { Link } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { AlertCircle, BellOff, Loader2, Users } from "lucide-react"
import { toast } from "sonner"
import { getSubscribedChannels, toggleSubscription } from "@/api/subscription.api"
import { useCurrentUser } from "@/hooks/useAuth"
import { getErrorMessage } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

export function SubscriptionsPage() {
  const { data: user } = useCurrentUser()
  const queryClient = useQueryClient()

  const {
    data: subscriptions = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["subscribedChannels", user?._id],
    queryFn: () => getSubscribedChannels(user._id),
    enabled: Boolean(user?._id),
  })

  const unsubscribeMutation = useMutation({
    mutationFn: toggleSubscription,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscribedChannels"] })
      toast.success("Unsubscribed from channel")
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to update subscription"))
    },
  })

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <Users className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Subscriptions</h1>
          <p className="text-sm text-muted-foreground">
            Channels you follow on VideoStream
          </p>
        </div>
      </div>

      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="p-4">
              <div className="flex items-center gap-3">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {!isLoading && isError && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-12 text-center">
          <AlertCircle className="mb-3 h-9 w-9 text-destructive" />
          <p className="text-sm text-muted-foreground">
            {getErrorMessage(error, "Could not load your subscriptions.")}
          </p>
          <Button variant="secondary" size="sm" onClick={() => refetch()} className="mt-4">
            Try again
          </Button>
        </div>
      )}

      {!isLoading && !isError && subscriptions.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card/50 px-6 py-16 text-center">
          <Users className="mb-3 h-10 w-10 text-muted-foreground" />
          <h2 className="text-lg font-semibold">No subscriptions yet</h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Explore videos on the home feed and subscribe to creators you enjoy.
          </p>
          <Button asChild className="mt-5">
            <Link to="/">Browse Videos</Link>
          </Button>
        </div>
      )}

      {!isLoading && !isError && subscriptions.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subscriptions.map((sub) => {
            const channel = sub.channelDetails
            if (!channel) return null
            return (
              <Card key={sub._id} className="border-border/70">
                <CardContent className="flex items-center justify-between gap-3 p-4">
                  <Link
                    to={`/channel/${channel.username}`}
                    className="flex min-w-0 items-center gap-3"
                  >
                    <Avatar className="h-12 w-12 shrink-0 border border-border">
                      <AvatarImage src={channel.avatar} alt={channel.fullName} />
                      <AvatarFallback>
                        {channel.username?.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground hover:text-primary">
                        {channel.fullName}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        @{channel.username}
                      </p>
                    </div>
                  </Link>

                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => unsubscribeMutation.mutate(channel._id)}
                    disabled={unsubscribeMutation.isPending}
                    className="shrink-0 rounded-full"
                  >
                    {unsubscribeMutation.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <BellOff className="h-3.5 w-3.5" />
                    )}
                    <span>Subscribed</span>
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
