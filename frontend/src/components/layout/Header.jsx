import { useEffect, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import {
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Upload,
  User,
  X,
} from "lucide-react"
import { useCurrentUser, useLogout } from "@/hooks/useAuth"
import { Logo } from "@/components/shared/Logo"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function Header({ onToggleSidebar, onOpenMobileMenu }) {
  const { data: user } = useCurrentUser()
  const { mutate: logout, isPending: isLoggingOut } = useLogout()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const currentQuery = searchParams.get("query") || ""
  const [searchValue, setSearchValue] = useState(currentQuery)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)

  useEffect(() => {
    setSearchValue(currentQuery)
  }, [currentQuery])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    const trimmed = searchValue.trim()
    if (trimmed) {
      navigate(`/?query=${encodeURIComponent(trimmed)}`)
    } else {
      navigate("/")
    }
    setMobileSearchOpen(false)
  }

  const handleClearSearch = () => {
    setSearchValue("")
    if (currentQuery) {
      navigate("/")
    }
  }

  const initials = user?.fullName
    ? user.fullName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : user?.username?.slice(0, 2).toUpperCase() || "VS"

  return (
    <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-md lg:px-6">
      {/* Mobile Search Overlay */}
      {mobileSearchOpen ? (
        <form onSubmit={handleSearchSubmit} className="flex w-full items-center gap-2 sm:hidden">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setMobileSearchOpen(false)}
            aria-label="Close search"
          >
            <X className="h-5 w-5" />
          </Button>
          <div className="relative flex-1">
            <input
              type="text"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search videos..."
              autoFocus
              className="h-10 w-full rounded-full border border-input bg-secondary/60 pl-4 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
            {searchValue && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <Button type="submit" size="icon" variant="secondary" className="rounded-full" aria-label="Search">
            <Search className="h-4 w-4" />
          </Button>
        </form>
      ) : (
        <>
          {/* Left: Menu trigger & Brand */}
          <div className="flex items-center gap-2 sm:gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={onOpenMobileMenu}
              className="lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggleSidebar}
              className="hidden lg:inline-flex"
              aria-label="Toggle sidebar"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <Link to="/" className="focus:outline-none">
              <Logo />
            </Link>
          </div>

          {/* Center: Desktop Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden max-w-xl flex-1 items-center sm:flex"
          >
            <div className="relative flex w-full items-center">
              <input
                type="text"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="Search videos by title or description..."
                className="h-10 w-full rounded-l-full border border-r-0 border-input bg-secondary/50 pl-4 pr-9 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:bg-background focus:outline-none"
              />
              {searchValue && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="flex h-10 items-center justify-center rounded-r-full border border-input bg-secondary px-4 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
              aria-label="Submit search"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          {/* Right: Actions & User Menu */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileSearchOpen(true)}
              className="sm:hidden"
              aria-label="Search"
            >
              <Search className="h-5 w-5" />
            </Button>

            <Button asChild variant="secondary" size="sm" className="hidden sm:inline-flex rounded-full">
              <Link to="/upload">
                <Upload className="h-4 w-4" />
                <span>Create</span>
              </Link>
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-full p-0.5 ring-offset-background transition hover:ring-2 hover:ring-primary/50 focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
                  aria-label="User menu"
                >
                  <Avatar className="h-9 w-9 border border-border">
                    <AvatarImage src={user?.avatar} alt={user?.fullName || user?.username} />
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex items-center gap-3 py-1">
                    <Avatar className="h-10 w-10 border border-border">
                      <AvatarImage src={user?.avatar} alt={user?.fullName} />
                      <AvatarFallback>{initials}</AvatarFallback>
                    </Avatar>
                    <div className="flex min-w-0 flex-col">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {user?.fullName || "Creator"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        @{user?.username}
                      </p>
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem asChild>
                    <Link to={`/channel/${user?.username}`}>
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span>Your Channel</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard">
                      <LayoutDashboard className="h-4 w-4 text-muted-foreground" />
                      <span>Creator Studio</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="sm:hidden">
                    <Link to="/upload">
                      <Upload className="h-4 w-4 text-muted-foreground" />
                      <span>Upload Video</span>
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => logout()}
                  disabled={isLoggingOut}
                  className="text-destructive focus:bg-destructive/15 focus:text-destructive"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{isLoggingOut ? "Signing out..." : "Sign out"}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </>
      )}
    </header>
  )
}
