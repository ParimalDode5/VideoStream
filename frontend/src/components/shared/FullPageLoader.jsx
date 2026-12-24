import { Logo } from "@/components/shared/Logo"

export function FullPageLoader() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background text-foreground">
      <div className="animate-pulse">
        <Logo />
      </div>
      <div className="h-1 w-32 overflow-hidden rounded-full bg-secondary">
        <div className="h-full w-1/2 animate-[pulse_1.2s_ease-in-out_infinite] rounded-full bg-primary" />
      </div>
      <p className="text-xs text-muted-foreground">Restoring your session...</p>
    </div>
  )
}
