import { useState } from "react"
import { Link } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  AlertCircle,
  Film,
  ListVideo,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react"
import { toast } from "sonner"
import {
  createPlaylist,
  deletePlaylist,
  getUserPlaylists,
  updatePlaylist,
} from "@/api/playlist.api"
import { useCurrentUser } from "@/hooks/useAuth"
import { formatTimeAgo } from "@/lib/format"
import { getErrorMessage } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"

export function PlaylistsPage() {
  const { data: user } = useCurrentUser()
  const queryClient = useQueryClient()

  const [createOpen, setCreateOpen] = useState(false)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")

  const [editingPlaylist, setEditingPlaylist] = useState(null)
  const [editName, setEditName] = useState("")
  const [editDescription, setEditDescription] = useState("")

  const [deletingPlaylist, setDeletingPlaylist] = useState(null)

  const {
    data: playlists = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["playlists", user?._id],
    queryFn: () => getUserPlaylists(user._id),
    enabled: Boolean(user?._id),
  })

  const createMutation = useMutation({
    mutationFn: createPlaylist,
    onSuccess: () => {
      setName("")
      setDescription("")
      setCreateOpen(false)
      queryClient.invalidateQueries({ queryKey: ["playlists", user?._id] })
      toast.success("Playlist created")
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to create playlist")),
  })

  const updateMutation = useMutation({
    mutationFn: updatePlaylist,
    onSuccess: () => {
      setEditingPlaylist(null)
      queryClient.invalidateQueries({ queryKey: ["playlists", user?._id] })
      toast.success("Playlist updated")
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to update playlist")),
  })

  const deleteMutation = useMutation({
    mutationFn: deletePlaylist,
    onSuccess: () => {
      setDeletingPlaylist(null)
      queryClient.invalidateQueries({ queryKey: ["playlists", user?._id] })
      toast.success("Playlist deleted")
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to delete playlist")),
  })

  const handleCreateSubmit = (e) => {
    e.preventDefault()
    if (!name.trim() || !description.trim()) {
      toast.error("Both name and description are required")
      return
    }
    createMutation.mutate({ name: name.trim(), description: description.trim() })
  }

  const openEdit = (playlist) => {
    setEditingPlaylist(playlist)
    setEditName(playlist.name || "")
    setEditDescription(playlist.description || "")
  }

  const handleEditSubmit = (e) => {
    e.preventDefault()
    if (!editingPlaylist) return
    if (!editName.trim() && !editDescription.trim()) {
      toast.error("Please enter a name or description")
      return
    }
    updateMutation.mutate({
      playlistId: editingPlaylist._id,
      name: editName.trim(),
      description: editDescription.trim(),
    })
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <ListVideo className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Playlists</h1>
            <p className="text-sm text-muted-foreground">
              Organize your favorite videos into curated collections
            </p>
          </div>
        </div>

        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>New Playlist</span>
        </Button>
      </div>

      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="p-5 space-y-3">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-1/3" />
            </Card>
          ))}
        </div>
      )}

      {!isLoading && isError && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/5 py-12 text-center">
          <AlertCircle className="mb-3 h-9 w-9 text-destructive" />
          <p className="text-sm text-muted-foreground">
            {getErrorMessage(error, "Could not load your playlists.")}
          </p>
          <Button variant="secondary" size="sm" onClick={() => refetch()} className="mt-4">
            Try again
          </Button>
        </div>
      )}

      {!isLoading && !isError && playlists.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card/50 py-16 text-center">
          <ListVideo className="mb-3 h-10 w-10 text-muted-foreground" />
          <h2 className="text-lg font-semibold">No playlists yet</h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Create a playlist to group videos you want to watch again or share.
          </p>
          <Button onClick={() => setCreateOpen(true)} className="mt-5">
            <Plus className="h-4 w-4" />
            <span>Create Playlist</span>
          </Button>
        </div>
      )}

      {!isLoading && !isError && playlists.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {playlists.map((playlist) => (
            <Card
              key={playlist._id}
              className="flex flex-col justify-between border-border/80 transition-colors hover:border-primary/40"
            >
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to={`/playlists/${playlist._id}`}
                    className="min-w-0 flex-1 space-y-1"
                  >
                    <CardTitle className="truncate text-lg hover:text-primary">
                      {playlist.name}
                    </CardTitle>
                    <CardDescription className="line-clamp-2">
                      {playlist.description}
                    </CardDescription>
                  </Link>
                </div>
              </CardHeader>

              <CardContent className="flex items-center justify-between pt-0">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Film className="h-3.5 w-3.5 text-primary" />
                  <span>
                    {playlist.videos?.length || 0} video
                    {playlist.videos?.length === 1 ? "" : "s"}
                  </span>
                  <span aria-hidden="true">•</span>
                  <span>{formatTimeAgo(playlist.updatedAt || playlist.createdAt)}</span>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => openEdit(playlist)}
                    aria-label="Edit playlist"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => setDeletingPlaylist(playlist)}
                    aria-label="Delete playlist"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Playlist Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Playlist</DialogTitle>
            <DialogDescription>
              Give your playlist a name and a short description.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="create-playlist-name">Name</Label>
              <Input
                id="create-playlist-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Coding Tutorials"
                disabled={createMutation.isPending}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-playlist-desc">Description</Label>
              <textarea
                id="create-playlist-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What is this playlist about?"
                disabled={createMutation.isPending}
                className="w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setCreateOpen(false)}
                disabled={createMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Create</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Playlist Dialog */}
      <Dialog
        open={Boolean(editingPlaylist)}
        onOpenChange={(open) => !open && setEditingPlaylist(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Playlist</DialogTitle>
            <DialogDescription>Update your playlist name and description.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-playlist-name">Name</Label>
              <Input
                id="edit-playlist-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                disabled={updateMutation.isPending}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-playlist-desc">Description</Label>
              <textarea
                id="edit-playlist-desc"
                rows={3}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                disabled={updateMutation.isPending}
                className="w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEditingPlaylist(null)}
                disabled={updateMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Save</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Playlist Dialog */}
      <Dialog
        open={Boolean(deletingPlaylist)}
        onOpenChange={(open) => !open && setDeletingPlaylist(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Playlist</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &ldquo;{deletingPlaylist?.name}&rdquo;? Videos
              inside it will not be deleted.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setDeletingPlaylist(null)}
              disabled={deleteMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() =>
                deletingPlaylist && deleteMutation.mutate(deletingPlaylist._id)
              }
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Delete</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
