import { useMemo } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import {
  AlertCircle,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Film,
  RefreshCw,
  Search,
  Upload,
  X,
} from "lucide-react"
import { getPaginatedVideos } from "@/api/video.api"
import { getErrorMessage } from "@/lib/utils"
import { VideoCard } from "@/components/video/VideoCard"
import { VideoCardSkeleton } from "@/components/video/VideoCardSkeleton"
import { Button } from "@/components/ui/button"

const SORT_OPTIONS = [
  { id: "latest", label: "Latest", sortBy: "createdAt", sortType: "desc" },
  { id: "popular", label: "Most Viewed", sortBy: "views", sortType: "desc" },
  { id: "oldest", label: "Oldest", sortBy: "createdAt", sortType: "asc" },
  { id: "longest", label: "Longest", sortBy: "duration", sortType: "desc" },
  { id: "shortest", label: "Shortest", sortBy: "duration", sortType: "asc" },
]

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get("query") || ""
  const sortBy = searchParams.get("sortBy") || "createdAt"
  const sortType = searchParams.get("sortType") || "desc"
  const rawPage = Number(searchParams.get("page") || "1")
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1

  const activeSortId = useMemo(() => {
    return (
      SORT_OPTIONS.find((opt) => opt.sortBy === sortBy && opt.sortType === sortType)?.id ||
      "latest"
    )
  }, [sortBy, sortType])

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["videos", { query, sortBy, sortType, page }],
    queryFn: () => getPaginatedVideos({ query, sortBy, sortType, page, limit: 12 }),
  })

  const videos = data?.videos || []
  const pagination = data?.pagination || {
    page,
    limit: 12,
    totalRecords: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  }

  const handleSortChange = (option) => {
    const next = new URLSearchParams(searchParams)
    next.set("sortBy", option.sortBy)
    next.set("sortType", option.sortType)
    next.set("page", "1")
    setSearchParams(next)
  }

  const handlePageChange = (nextPage) => {
    const next = new URLSearchParams(searchParams)
    next.set("page", String(nextPage))
    setSearchParams(next)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const clearSearch = () => {
    const next = new URLSearchParams(searchParams)
    next.delete("query")
    next.set("page", "1")
    setSearchParams(next)
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      {/* Top Filter & Sort Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {SORT_OPTIONS.map((option) => {
            const isActive = option.id === activeSortId
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => handleSortChange(option)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-secondary text-secondary-foreground hover:bg-accent"
                }`}
              >
                {option.sortType === "asc" ? (
                  <ArrowUpNarrowWide className="h-3.5 w-3.5" />
                ) : (
                  <ArrowDownWideNarrow className="h-3.5 w-3.5" />
                )}
                <span>{option.label}</span>
              </button>
            )
          })}
        </div>

        {query && (
          <div className="flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs">
            <Search className="h-3.5 w-3.5 text-primary" />
            <span className="text-muted-foreground">Results for</span>
            <span className="max-w-[180px] truncate font-semibold text-foreground">
              &ldquo;{query}&rdquo;
            </span>
            <button
              type="button"
              onClick={clearSearch}
              className="ml-1 rounded-full p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <VideoCardSkeleton key={idx} />
          ))}
        </div>
      )}

      {/* Error State */}
      {!isLoading && isError && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-16 text-center">
          <AlertCircle className="mb-3 h-10 w-10 text-destructive" />
          <h2 className="text-lg font-semibold">Failed to load videos</h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            {getErrorMessage(error, "Could not fetch the video feed.")}
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="mt-5"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
            <span>Try again</span>
          </Button>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !isError && videos.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card/50 px-6 py-20 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
            <Film className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-semibold">
            {query ? `No videos found for "${query}"` : "No videos published yet"}
          </h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            {query
              ? "Try a different keyword or clear your search filter to browse all videos."
              : "Be the first creator to upload a video to VideoStream."}
          </p>
          <div className="mt-5 flex items-center gap-3">
            {query ? (
              <Button variant="secondary" onClick={clearSearch}>
                Clear search
              </Button>
            ) : (
              <Button asChild>
                <Link to="/upload">
                  <Upload className="h-4 w-4" />
                  <span>Upload Video</span>
                </Link>
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Video Grid */}
      {!isLoading && !isError && videos.length > 0 && (
        <>
          <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {videos.map((video) => (
              <VideoCard key={video._id} video={video} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
              <p className="text-xs text-muted-foreground">
                Page <span className="font-semibold text-foreground">{pagination.page}</span> of{" "}
                <span className="font-semibold text-foreground">{pagination.totalPages}</span>{" "}
                ({pagination.totalRecords} video{pagination.totalRecords === 1 ? "" : "s"})
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={!pagination.hasPrevPage || isFetching}
                  onClick={() => handlePageChange(pagination.page - 1)}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={!pagination.hasNextPage || isFetching}
                  onClick={() => handlePageChange(pagination.page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
