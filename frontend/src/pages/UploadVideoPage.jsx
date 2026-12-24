import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Film, ImagePlus, Loader2, Upload, Video, X } from "lucide-react"
import { toast } from "sonner"
import { publishVideo } from "@/api/video.api"
import { getErrorMessage } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function UploadVideoPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [videoFile, setVideoFile] = useState(null)
  const [videoPreview, setVideoPreview] = useState("")
  const [thumbnailFile, setThumbnailFile] = useState(null)
  const [thumbnailPreview, setThumbnailPreview] = useState("")
  const [uploadProgress, setUploadProgress] = useState(0)
  const [formError, setFormError] = useState("")

  useEffect(() => {
    return () => {
      if (videoPreview) URL.revokeObjectURL(videoPreview)
      if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview)
    }
  }, [videoPreview, thumbnailPreview])

  const uploadMutation = useMutation({
    mutationFn: (formData) =>
      publishVideo(formData, (progressEvent) => {
        if (progressEvent.total) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total)
          setUploadProgress(percent)
        }
      }),
    onSuccess: (createdVideo) => {
      queryClient.invalidateQueries({ queryKey: ["videos"] })
      queryClient.invalidateQueries({ queryKey: ["dashboardStats"] })
      queryClient.invalidateQueries({ queryKey: ["dashboardVideos"] })
      toast.success("Video published successfully!")
      if (createdVideo?._id) {
        navigate(`/watch/${createdVideo._id}`)
      } else {
        navigate("/dashboard")
      }
    },
    onError: (err) => {
      setUploadProgress(0)
      toast.error(getErrorMessage(err, "Failed to upload video."))
    },
  })

  const handleVideoChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (videoPreview) URL.revokeObjectURL(videoPreview)
    setVideoFile(file)
    setVideoPreview(URL.createObjectURL(file))
  }

  const handleThumbnailChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview)
    setThumbnailFile(file)
    setThumbnailPreview(URL.createObjectURL(file))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setFormError("")

    if (!title.trim() || !description.trim()) {
      setFormError("Title and description are required.")
      return
    }
    if (!videoFile) {
      setFormError("Please select a video file to upload.")
      return
    }
    if (!thumbnailFile) {
      setFormError("Please select a thumbnail image.")
      return
    }

    const formData = new FormData()
    formData.append("title", title.trim())
    formData.append("description", description.trim())
    formData.append("video", videoFile)
    formData.append("thumbnail", thumbnailFile)

    setUploadProgress(0)
    uploadMutation.mutate(formData)
  }

  const isPending = uploadMutation.isPending

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <Upload className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Upload Video</h1>
          <p className="text-sm text-muted-foreground">
            Publish a new video to your VideoStream channel
          </p>
        </div>
      </div>

      <Card className="border-border/80">
        <CardHeader>
          <CardTitle>Video Details</CardTitle>
          <CardDescription>
            Both a video file and a thumbnail image are required to publish.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-6">
            {formError && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">
                {formError}
              </div>
            )}

            <div className="grid gap-6 md:grid-cols-2">
              {/* Video Picker */}
              <div className="space-y-2">
                <Label>
                  Video File <span className="text-primary">*</span>
                </Label>
                {videoPreview ? (
                  <div className="relative overflow-hidden rounded-xl border border-border bg-black">
                    <video
                      src={videoPreview}
                      controls
                      className="aspect-video w-full object-contain"
                    />
                    {!isPending && (
                      <button
                        type="button"
                        onClick={() => {
                          URL.revokeObjectURL(videoPreview)
                          setVideoFile(null)
                          setVideoPreview("")
                        }}
                        className="absolute right-2 top-2 rounded-full bg-black/75 p-1.5 text-white hover:bg-black cursor-pointer"
                        aria-label="Remove selected video"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                    <div className="border-t border-border bg-card px-3 py-2 text-xs text-muted-foreground truncate">
                      {videoFile?.name} ({(videoFile?.size / (1024 * 1024)).toFixed(1)} MB)
                    </div>
                  </div>
                ) : (
                  <label
                    htmlFor="video-upload"
                    className="flex aspect-video cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-secondary/30 p-6 text-center transition hover:border-primary hover:bg-secondary/50"
                  >
                    <Film className="h-8 w-8 text-muted-foreground" />
                    <span className="text-sm font-medium">Select video file</span>
                    <span className="text-xs text-muted-foreground">MP4, WebM, MOV</span>
                  </label>
                )}
                <input
                  id="video-upload"
                  type="file"
                  accept="video/*"
                  onChange={handleVideoChange}
                  disabled={isPending}
                  className="hidden"
                />
              </div>

              {/* Thumbnail Picker */}
              <div className="space-y-2">
                <Label>
                  Thumbnail Image <span className="text-primary">*</span>
                </Label>
                {thumbnailPreview ? (
                  <div className="relative overflow-hidden rounded-xl border border-border bg-secondary">
                    <img
                      src={thumbnailPreview}
                      alt="Thumbnail preview"
                      className="aspect-video w-full object-cover"
                    />
                    {!isPending && (
                      <button
                        type="button"
                        onClick={() => {
                          URL.revokeObjectURL(thumbnailPreview)
                          setThumbnailFile(null)
                          setThumbnailPreview("")
                        }}
                        className="absolute right-2 top-2 rounded-full bg-black/75 p-1.5 text-white hover:bg-black cursor-pointer"
                        aria-label="Remove selected thumbnail"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                    <div className="border-t border-border bg-card px-3 py-2 text-xs text-muted-foreground truncate">
                      {thumbnailFile?.name}
                    </div>
                  </div>
                ) : (
                  <label
                    htmlFor="thumbnail-upload"
                    className="flex aspect-video cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-secondary/30 p-6 text-center transition hover:border-primary hover:bg-secondary/50"
                  >
                    <ImagePlus className="h-8 w-8 text-muted-foreground" />
                    <span className="text-sm font-medium">Select thumbnail</span>
                    <span className="text-xs text-muted-foreground">16:9 JPG, PNG, WebP</span>
                  </label>
                )}
                <input
                  id="thumbnail-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleThumbnailChange}
                  disabled={isPending}
                  className="hidden"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="title">
                Title <span className="text-primary">*</span>
              </Label>
              <Input
                id="title"
                type="text"
                placeholder="Give your video a compelling title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={isPending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">
                Description <span className="text-primary">*</span>
              </Label>
              <textarea
                id="description"
                rows={4}
                placeholder="Tell viewers about your video..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={isPending}
                className="w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              />
            </div>

            {isPending && (
              <div className="space-y-2 rounded-xl border border-border bg-secondary/40 p-4">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="flex items-center gap-2 text-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                    {uploadProgress < 100
                      ? "Uploading files to server..."
                      : "Processing on Cloudinary..."}
                  </span>
                  <span className="text-primary">{uploadProgress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => navigate(-1)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Publishing...</span>
                  </>
                ) : (
                  <>
                    <Video className="h-4 w-4" />
                    <span>Publish Video</span>
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </form>
      </Card>
    </div>
  )
}
