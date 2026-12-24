import { useState } from "react"
import { Link } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  AlertCircle,
  Check,
  Loader2,
  MessageSquare,
  Pencil,
  Send,
  ThumbsUp,
  Trash2,
  X,
} from "lucide-react"
import { toast } from "sonner"
import {
  addComment,
  deleteComment,
  getVideoComments,
  updateComment,
} from "@/api/comment.api"
import { toggleCommentLike } from "@/api/like.api"
import { useCurrentUser } from "@/hooks/useAuth"
import { formatTimeAgo } from "@/lib/format"
import { getErrorMessage } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

export function CommentsSection({ videoId, commentsCount }) {
  const { data: currentUser } = useCurrentUser()
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const limit = 10
  const [newCommentText, setNewCommentText] = useState("")
  const [editingId, setEditingId] = useState(null)
  const [editingText, setEditingText] = useState("")
  const [likedComments, setLikedComments] = useState({})

  const queryKey = ["comments", videoId, page]

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey,
    queryFn: () => getVideoComments(videoId, { page, limit }),
    enabled: Boolean(videoId),
  })

  const comments = data?.comments || []
  const pagination = data?.pagination || {
    page,
    limit,
    totalRecords: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: page > 1,
  }

  const addMutation = useMutation({
    mutationFn: addComment,
    onSuccess: () => {
      setNewCommentText("")
      setPage(1)
      queryClient.setQueryData(["video", videoId], (old) =>
        old ? { ...old, commentsCount: (old.commentsCount ?? 0) + 1 } : old
      )
      queryClient.invalidateQueries({ queryKey: ["comments", videoId] })
      queryClient.invalidateQueries({ queryKey: ["video", videoId] })
      queryClient.invalidateQueries({ queryKey: ["videos"] })
      toast.success("Comment posted")
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to post comment"))
    },
  })

  const updateMutation = useMutation({
    mutationFn: updateComment,
    onSuccess: () => {
      setEditingId(null)
      setEditingText("")
      queryClient.invalidateQueries({ queryKey: ["comments", videoId] })
      toast.success("Comment updated")
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to update comment"))
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteComment,
    onSuccess: () => {
      queryClient.setQueryData(["video", videoId], (old) =>
        old ? { ...old, commentsCount: Math.max(0, (old.commentsCount ?? 1) - 1) } : old
      )
      queryClient.invalidateQueries({ queryKey: ["comments", videoId] })
      queryClient.invalidateQueries({ queryKey: ["video", videoId] })
      queryClient.invalidateQueries({ queryKey: ["videos"] })
      toast.success("Comment deleted")
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to delete comment"))
    },
  })

  const likeMutation = useMutation({
    mutationFn: toggleCommentLike,
    onSuccess: (data, commentId) => {
      setLikedComments((prev) => ({
        ...prev,
        [commentId]: Boolean(data?.isLiked),
      }))
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to toggle comment like"))
    },
  })

  const handleAddSubmit = (e) => {
    e.preventDefault()
    const trimmed = newCommentText.trim()
    if (!trimmed) return
    addMutation.mutate({ videoId, comment: trimmed })
  }

  const startEdit = (comment) => {
    setEditingId(comment._id)
    setEditingText(comment.content)
  }

  const handleUpdateSubmit = (commentId) => {
    const trimmed = editingText.trim()
    if (!trimmed) return
    updateMutation.mutate({ commentId, newComment: trimmed })
  }

  return (
    <section className="space-y-6 pt-2">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-semibold">Comments</h2>
        {!isLoading && (
          <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
            {typeof commentsCount === "number"
              ? commentsCount
              : `${comments.length}${comments.length === limit ? "+" : ""}`}
          </span>
        )}
      </div>

      {/* Add Comment Form */}
      <form onSubmit={handleAddSubmit} className="flex items-start gap-3">
        <Avatar className="mt-0.5 h-9 w-9 shrink-0 border border-border">
          <AvatarImage src={currentUser?.avatar} alt={currentUser?.fullName} />
          <AvatarFallback>
            {currentUser?.username?.slice(0, 2).toUpperCase() || "U"}
          </AvatarFallback>
        </Avatar>
        <div className="flex flex-1 flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={newCommentText}
            onChange={(e) => setNewCommentText(e.target.value)}
            placeholder="Add a public comment..."
            disabled={addMutation.isPending}
            className="h-10 flex-1 rounded-xl border border-input bg-secondary/40 px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-background focus:outline-none"
          />
          <Button
            type="submit"
            disabled={!newCommentText.trim() || addMutation.isPending}
            className="shrink-0"
          >
            {addMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span>Comment</span>
          </Button>
        </div>
      </form>

      {/* Loading Skeletons */}
      {isLoading && (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-start gap-3">
              <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-36" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {!isLoading && isError && (
        <div className="flex items-center justify-between rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
          <div className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{getErrorMessage(error, "Could not load comments.")}</span>
          </div>
          <Button variant="ghost" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !isError && comments.length === 0 && (
        <div className="rounded-xl border border-border/60 bg-card/40 px-4 py-8 text-center text-sm text-muted-foreground">
          {page > 1
            ? "No more comments on this page."
            : "No comments yet. Be the first to share your thoughts!"}
        </div>
      )}

      {/* Comments List */}
      {!isLoading && !isError && comments.length > 0 && (
        <div className="space-y-4">
          {comments.map((item) => {
            const comment = item.VideoComments
            const owner = item.VideoCommentsOwner
            if (!comment) return null

            const isOwner =
              currentUser?._id &&
              (comment.owner === currentUser._id || owner?._id === currentUser._id)
            const isEditing = editingId === comment._id
            const isLiked = Boolean(likedComments[comment._id])

            return (
              <div
                key={comment._id}
                className="flex items-start gap-3 rounded-xl border border-border/50 bg-card/50 p-3.5"
              >
                <Link to={`/channel/${owner?.username || ""}`} className="shrink-0">
                  <Avatar className="h-9 w-9 border border-border">
                    <AvatarImage src={owner?.avatar} alt={owner?.fullName} />
                    <AvatarFallback>
                      {owner?.username?.slice(0, 2).toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                </Link>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <Link
                        to={`/channel/${owner?.username || ""}`}
                        className="font-semibold text-foreground hover:text-primary"
                      >
                        @{owner?.username || "user"}
                      </Link>
                      <span className="text-muted-foreground">
                        {formatTimeAgo(comment.createdAt)}
                      </span>
                    </div>

                    {isOwner && !isEditing && (
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-foreground"
                          onClick={() => startEdit(comment)}
                          aria-label="Edit comment"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          onClick={() => deleteMutation.mutate(comment._id)}
                          disabled={deleteMutation.isPending}
                          aria-label="Delete comment"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                      <input
                        type="text"
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        className="h-9 flex-1 rounded-lg border border-input bg-background px-3 text-sm focus:border-primary focus:outline-none"
                        autoFocus
                      />
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleUpdateSubmit(comment._id)}
                          disabled={!editingText.trim() || updateMutation.isPending}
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
                          onClick={() => {
                            setEditingId(null)
                            setEditingText("")
                          }}
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Cancel</span>
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap break-words text-sm text-foreground/90">
                      {comment.content}
                    </p>
                  )}

                  <div className="pt-0.5">
                    <button
                      type="button"
                      onClick={() => likeMutation.mutate(comment._id)}
                      disabled={likeMutation.isPending}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        isLiked
                          ? "bg-primary/15 text-primary"
                          : "text-muted-foreground hover:bg-accent hover:text-foreground"
                      }`}
                    >
                      <ThumbsUp className={`h-3.5 w-3.5 ${isLiked ? "fill-current" : ""}`} />
                      <span>{isLiked ? "Liked" : "Like"}</span>
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Pagination */}
      {(pagination.hasPrevPage || pagination.hasNextPage || pagination.totalPages > 1) && (
        <div className="flex items-center justify-between pt-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={!pagination.hasPrevPage || isLoading || isFetching}
          >
            Previous
          </Button>
          <span className="text-xs text-muted-foreground">
            Page {pagination.page}
            {pagination.totalPages > 0 ? ` of ${pagination.totalPages}` : ""}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setPage((p) => p + 1)}
            disabled={!pagination.hasNextPage || isLoading || isFetching}
          >
            Next
          </Button>
        </div>
      )}
    </section>
  )
}
