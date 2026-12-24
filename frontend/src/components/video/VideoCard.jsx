import { Link } from "react-router-dom"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { formatDuration, formatTimeAgo, formatViews, normalizeOwner } from "@/lib/format"

export function VideoCard({ video }) {
  const owner = normalizeOwner(video.owner)
  const initials = owner?.fullName
    ? owner.fullName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : owner?.username?.slice(0, 2).toUpperCase() || "CH"

  return (
    <article className="group flex flex-col gap-3">
      <Link
        to={`/watch/${video._id}`}
        className="relative aspect-video w-full overflow-hidden rounded-xl border border-border/60 bg-secondary"
      >
        <img
          src={video.thumbnail}
          alt={video.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <span className="absolute bottom-2 right-2 rounded-md bg-black/80 px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-white backdrop-blur-xs">
          {formatDuration(video.duration)}
        </span>
      </Link>

      <div className="flex items-start gap-3 px-0.5">
        {owner?.username ? (
          <Link to={`/channel/${owner.username}`} className="mt-0.5 shrink-0">
            <Avatar className="h-9 w-9 border border-border">
              <AvatarImage src={owner.avatar} alt={owner.fullName || owner.username} />
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
          </Link>
        ) : (
          <Avatar className="mt-0.5 h-9 w-9 shrink-0 border border-border">
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        )}

        <div className="min-w-0 flex-1">
          <Link
            to={`/watch/${video._id}`}
            className="line-clamp-2 text-sm font-semibold leading-snug text-foreground transition-colors group-hover:text-primary"
          >
            {video.title}
          </Link>

          {owner && (
            <Link
              to={`/channel/${owner.username}`}
              className="mt-1 block truncate text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              {owner.fullName || `@${owner.username}`}
            </Link>
          )}

          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <span>{formatViews(video.views)}</span>
            {typeof video.likesCount === "number" && (
              <>
                <span aria-hidden="true">•</span>
                <span>
                  {video.likesCount} like{video.likesCount === 1 ? "" : "s"}
                </span>
              </>
            )}
            {typeof video.commentsCount === "number" && (
              <>
                <span aria-hidden="true">•</span>
                <span>
                  {video.commentsCount} comment{video.commentsCount === 1 ? "" : "s"}
                </span>
              </>
            )}
            <span aria-hidden="true">•</span>
            <span>{formatTimeAgo(video.createdAt)}</span>
          </p>
        </div>
      </div>
    </article>
  )
}
