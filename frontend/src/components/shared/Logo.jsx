import { Play } from "lucide-react"

export function Logo({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm shadow-primary/30">
        <Play className="h-4 w-4 fill-current ml-0.5" />
      </div>
      {!compact && (
        <span className="text-lg font-bold tracking-tight text-foreground">
          Video<span className="text-primary">Stream</span>
        </span>
      )}
    </div>
  )
}
