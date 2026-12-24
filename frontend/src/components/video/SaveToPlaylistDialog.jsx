import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Check, ListPlus, Loader2, Plus } from "lucide-react"
import { toast } from "sonner"
import {
  addVideoToPlaylist,
  createPlaylist,
  getUserPlaylists,
  removeVideoFromPlaylist,
} from "@/api/playlist.api"
import { useCurrentUser } from "@/hooks/useAuth"
import { getErrorMessage } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"

export function SaveToPlaylistDialog({ videoId, open, onOpenChange }) {
  const { data: user } = useCurrentUser()
  const queryClient = useQueryClient()

  const [showCreateForm, setShowCreateForm] = useState(false)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")

  const { data: playlists = [], isLoading } = useQuery({
    queryKey: ["playlists", user?._id],
    queryFn: () => getUserPlaylists(user._id),
    enabled: Boolean(user?._id && open),
  })

  const toggleMutation = useMutation({
    mutationFn: ({ playlistId, isIncluded }) =>
      isIncluded
        ? removeVideoFromPlaylist({ playlistId, videoId })
        : addVideoToPlaylist({ playlistId, videoId }),
    onSuccess: (_, { isIncluded }) => {
      queryClient.invalidateQueries({ queryKey: ["playlists", user?._id] })
      queryClient.invalidateQueries({ queryKey: ["playlist"] })
      toast.success(isIncluded ? "Removed from playlist" : "Added to playlist")
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to update playlist"))
    },
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      const created = await createPlaylist({
        name: name.trim(),
        description: description.trim(),
      })
      if (created?._id && videoId) {
        await addVideoToPlaylist({ playlistId: created._id, videoId })
      }
      return created
    },
    onSuccess: () => {
      setName("")
      setDescription("")
      setShowCreateForm(false)
      queryClient.invalidateQueries({ queryKey: ["playlists", user?._id] })
      toast.success("Playlist created and video added")
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to create playlist"))
    },
  })

  const handleCreateSubmit = (e) => {
    e.preventDefault()
    if (!name.trim() || !description.trim()) {
      toast.error("Name and description are required")
      return
    }
    createMutation.mutate()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Save to playlist</DialogTitle>
          <DialogDescription>
            Select a playlist or create a new one for this video.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : playlists.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              You don&apos;t have any playlists yet.
            </p>
          ) : (
            playlists.map((pl) => {
              const isIncluded = Array.isArray(pl.videos) && pl.videos.includes(videoId)
              return (
                <button
                  key={pl._id}
                  type="button"
                  disabled={toggleMutation.isPending}
                  onClick={() =>
                    toggleMutation.mutate({ playlistId: pl._id, isIncluded })
                  }
                  className="flex w-full items-center justify-between rounded-xl border border-border/70 bg-secondary/40 px-3.5 py-2.5 text-left text-sm transition-colors hover:bg-accent cursor-pointer"
                >
                  <div className="min-w-0 pr-3">
                    <p className="truncate font-medium text-foreground">{pl.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {pl.videos?.length || 0} video{pl.videos?.length === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                      isIncluded
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-muted-foreground/50"
                    }`}
                  >
                    {isIncluded && <Check className="h-3.5 w-3.5" />}
                  </div>
                </button>
              )
            })
          )}
        </div>

        {showCreateForm ? (
          <form onSubmit={handleCreateSubmit} className="space-y-3 border-t border-border pt-4">
            <div className="space-y-1.5">
              <Label htmlFor="quick-playlist-name">Playlist Name</Label>
              <Input
                id="quick-playlist-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Watch Later"
                disabled={createMutation.isPending}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="quick-playlist-desc">Description</Label>
              <Input
                id="quick-playlist-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short description..."
                disabled={createMutation.isPending}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowCreateForm(false)}
                disabled={createMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={createMutation.isPending}>
                {createMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ListPlus className="h-3.5 w-3.5" />
                )}
                <span>Create &amp; Save</span>
              </Button>
            </div>
          </form>
        ) : (
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            onClick={() => setShowCreateForm(true)}
          >
            <Plus className="h-4 w-4" />
            <span>Create new playlist</span>
          </Button>
        )}
      </DialogContent>
    </Dialog>
  )
}
