import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  AlertCircle,
  Eye,
  EyeOff,
  Film,
  Heart,
  ImagePlus,
  LayoutDashboard,
  Loader2,
  Pencil,
  RefreshCw,
  Trash2,
  Upload,
  Users,
} from "lucide-react"
import { toast } from "sonner"
import { getChannelStats, getChannelVideos } from "@/api/dashboard.api"
import { deleteVideo, togglePublishStatus, updateVideo } from "@/api/video.api"
import { formatDuration, formatTimeAgo } from "@/lib/format"
import { getErrorMessage } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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

function StatCard({ title, value, icon: Icon, loading }) {
  return (
    <Card className="border-border/80">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {title}
        </CardTitle>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
          <Icon className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <div className="text-2xl font-bold tracking-tight">
            {Number(value ?? 0).toLocaleString()}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function CreatorDashboardPage() {
  const queryClient = useQueryClient()

  const [editingVideo, setEditingVideo] = useState(null)
  const [editTitle, setEditTitle] = useState("")
  const [editDescription, setEditDescription] = useState("")
  const [editThumbnailFile, setEditThumbnailFile] = useState(null)
  const [editThumbnailPreview, setEditThumbnailPreview] = useState("")

  const [deletingVideo, setDeletingVideo] = useState(null)

  useEffect(() => {
    return () => {
      if (editThumbnailPreview && editThumbnailPreview.startsWith("blob:")) {
        URL.revokeObjectURL(editThumbnailPreview)
      }
    }
  }, [editThumbnailPreview])

  const {
    data: stats,
    isLoading: isStatsLoading,
    isError: isStatsError,
  } = useQuery({
    queryKey: ["dashboardStats"],
    queryFn: getChannelStats,
  })

  const {
    data: videos = [],
    isLoading: isVideosLoading,
    isError: isVideosError,
    error: videosError,
    refetch: refetchVideos,
  } = useQuery({
    queryKey: ["dashboardVideos"],
    queryFn: getChannelVideos,
  })

  const togglePublishMutation = useMutation({
    mutationFn: togglePublishStatus,
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["dashboardVideos"] })
      queryClient.invalidateQueries({ queryKey: ["videos"] })
      toast.success(updated?.isPublished ? "Video published" : "Video set to private")
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to update publish status"))
    },
  })

  const updateMutation = useMutation({
    mutationFn: updateVideo,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dashboardVideos"] })
      queryClient.invalidateQueries({ queryKey: ["videos"] })
      if (editingVideo?._id) {
        queryClient.invalidateQueries({ queryKey: ["video", editingVideo._id] })
      }
      toast.success("Video updated successfully")
      closeEditModal()
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to update video"))
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteVideo,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dashboardVideos"] })
      queryClient.invalidateQueries({ queryKey: ["dashboardStats"] })
      queryClient.invalidateQueries({ queryKey: ["videos"] })
      toast.success("Video deleted")
      setDeletingVideo(null)
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to delete video"))
    },
  })

  const openEditModal = (video) => {
    setEditingVideo(video)
    setEditTitle(video.title || "")
    setEditDescription(video.description || "")
    setEditThumbnailFile(null)
    setEditThumbnailPreview(video.thumbnail || "")
  }

  const closeEditModal = () => {
    if (editThumbnailPreview && editThumbnailPreview.startsWith("blob:")) {
      URL.revokeObjectURL(editThumbnailPreview)
    }
    setEditingVideo(null)
    setEditTitle("")
    setEditDescription("")
    setEditThumbnailFile(null)
    setEditThumbnailPreview("")
  }

  const handleEditThumbnailChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (editThumbnailPreview && editThumbnailPreview.startsWith("blob:")) {
      URL.revokeObjectURL(editThumbnailPreview)
    }
    setEditThumbnailFile(file)
    setEditThumbnailPreview(URL.createObjectURL(file))
  }

  const handleEditSubmit = (e) => {
    e.preventDefault()
    if (!editingVideo) return
    if (!editTitle.trim() && !editDescription.trim() && !editThumbnailFile) {
      toast.error("Please modify at least one field")
      return
    }

    const formData = new FormData()
    if (editTitle.trim()) formData.append("title", editTitle.trim())
    if (editDescription.trim()) formData.append("description", editDescription.trim())
    if (editThumbnailFile) formData.append("thumbnail", editThumbnailFile)

    updateMutation.mutate({ videoId: editingVideo._id, formData })
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <LayoutDashboard className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Creator Studio</h1>
            <p className="text-sm text-muted-foreground">
              Track channel performance and manage your uploaded videos
            </p>
          </div>
        </div>

        <Button asChild>
          <Link to="/upload">
            <Upload className="h-4 w-4" />
            <span>Upload Video</span>
          </Link>
        </Button>
      </div>

      {/* KPI Stats */}
      {!isStatsError && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Views"
            value={stats?.TotalViews}
            icon={Eye}
            loading={isStatsLoading}
          />
          <StatCard
            title="Subscribers"
            value={stats?.TotalSubscribers}
            icon={Users}
            loading={isStatsLoading}
          />
          <StatCard
            title="Total Videos"
            value={stats?.TotalVideos}
            icon={Film}
            loading={isStatsLoading}
          />
          <StatCard
            title="Total Likes"
            value={stats?.TotalLikes}
            icon={Heart}
            loading={isStatsLoading}
          />
        </div>
      )}

      {/* Videos Management */}
      <Card className="border-border/80">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Your Videos</CardTitle>
          {!isVideosLoading && (
            <span className="text-xs text-muted-foreground">
              {videos.length} video{videos.length === 1 ? "" : "s"}
            </span>
          )}
        </CardHeader>

        <CardContent>
          {isVideosLoading && (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 rounded-xl border border-border/50 p-3">
                  <Skeleton className="aspect-video w-32 shrink-0 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!isVideosLoading && isVideosError && (
            <div className="flex flex-col items-center justify-center rounded-xl border border-destructive/30 bg-destructive/5 py-10 text-center">
              <AlertCircle className="mb-2 h-8 w-8 text-destructive" />
              <p className="text-sm text-muted-foreground">
                {getErrorMessage(videosError, "Failed to load your videos.")}
              </p>
              <Button variant="secondary" size="sm" onClick={() => refetchVideos()} className="mt-4">
                <RefreshCw className="h-4 w-4" />
                <span>Retry</span>
              </Button>
            </div>
          )}

          {!isVideosLoading && !isVideosError && videos.length === 0 && (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-14 text-center">
              <Film className="mb-3 h-10 w-10 text-muted-foreground" />
              <h3 className="text-base font-semibold">No videos uploaded yet</h3>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Upload your first video to start building your audience on VideoStream.
              </p>
              <Button asChild className="mt-4">
                <Link to="/upload">
                  <Upload className="h-4 w-4" />
                  <span>Upload Video</span>
                </Link>
              </Button>
            </div>
          )}

          {!isVideosLoading && !isVideosError && videos.length > 0 && (
            <div className="divide-y divide-border/60">
              {videos.map((video) => (
                <div
                  key={video._id}
                  className="flex flex-col gap-4 py-4 first:pt-0 last:pb-0 md:flex-row md:items-center md:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <Link
                      to={`/watch/${video._id}`}
                      className="relative aspect-video w-36 shrink-0 overflow-hidden rounded-lg border border-border bg-secondary"
                    >
                      <img
                        src={video.thumbnail}
                        alt={video.title}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.5 text-[10px] font-semibold text-white">
                        {formatDuration(video.duration)}
                      </span>
                    </Link>

                    <div className="min-w-0 space-y-1">
                      <Link
                        to={`/watch/${video._id}`}
                        className="line-clamp-1 font-semibold text-foreground hover:text-primary"
                      >
                        {video.title}
                      </Link>
                      <p className="line-clamp-1 text-xs text-muted-foreground">
                        {video.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span>{Number(video.views || 0).toLocaleString()} views</span>
                        <span aria-hidden="true">•</span>
                        <span>{formatTimeAgo(video.createdAt)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 md:shrink-0">
                    <button
                      type="button"
                      onClick={() => togglePublishMutation.mutate(video._id)}
                      disabled={togglePublishMutation.isPending}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        video.isPublished
                          ? "bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25"
                          : "bg-amber-500/15 text-amber-400 hover:bg-amber-500/25"
                      }`}
                    >
                      {video.isPublished ? (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          <span>Published</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          <span>Private</span>
                        </>
                      )}
                    </button>

                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => openEditModal(video)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeletingVideo(video)}
                      className="text-destructive hover:bg-destructive/15 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Video Dialog */}
      <Dialog open={Boolean(editingVideo)} onOpenChange={(open) => !open && closeEditModal()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Video</DialogTitle>
            <DialogDescription>
              Update the title, description, or thumbnail for your video.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Thumbnail</Label>
              <label
                htmlFor="edit-thumbnail"
                className="group relative block aspect-video w-full cursor-pointer overflow-hidden rounded-xl border border-border bg-secondary"
              >
                {editThumbnailPreview ? (
                  <img
                    src={editThumbnailPreview}
                    alt="Thumbnail"
                    className="h-full w-full object-cover transition group-hover:opacity-75"
                  />
                ) : null}
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition group-hover:opacity-100">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-black/80 px-3 py-1.5 text-xs font-medium text-white">
                    <ImagePlus className="h-4 w-4" />
                    Change thumbnail
                  </span>
                </div>
                <input
                  id="edit-thumbnail"
                  type="file"
                  accept="image/*"
                  onChange={handleEditThumbnailChange}
                  disabled={updateMutation.isPending}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-title">Title</Label>
              <Input
                id="edit-title"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                disabled={updateMutation.isPending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <textarea
                id="edit-description"
                rows={4}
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
                onClick={closeEditModal}
                disabled={updateMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save Changes</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deletingVideo)}
        onOpenChange={(open) => !open && setDeletingVideo(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Video</DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete &ldquo;{deletingVideo?.title}&rdquo;? This
              action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setDeletingVideo(null)}
              disabled={deleteMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => deletingVideo && deleteMutation.mutate(deletingVideo._id)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" />
                  <span>Delete Video</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
