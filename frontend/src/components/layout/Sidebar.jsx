import { NavLink } from "react-router-dom"
import {
  Clock,
  Heart,
  Home,
  LayoutDashboard,
  ListVideo,
  MessageSquare,
  Upload,
  User,
  Users,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useCurrentUser } from "@/hooks/useAuth"
import { Logo } from "@/components/shared/Logo"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

function SidebarLink({ to, icon: Icon, label, collapsed, onClick }) {
  return (
    <NavLink
      to={to}
      end={to === "/"}
      onClick={onClick}
      title={collapsed ? label : undefined}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
          collapsed && "justify-center px-2",
          isActive
            ? "bg-primary/15 text-primary"
            : "text-muted-foreground hover:bg-accent hover:text-foreground"
        )
      }
    >
      <Icon className="h-5 w-5 shrink-0" />
      {!collapsed && <span className="truncate">{label}</span>}
    </NavLink>
  )
}

function SidebarContent({ collapsed = false, onNavigate }) {
  const { data: user } = useCurrentUser()

  const mainLinks = [
    { to: "/", icon: Home, label: "Home" },
    { to: "/tweets", icon: MessageSquare, label: "Community Tweets" },
    { to: "/subscriptions", icon: Users, label: "Subscriptions" },
  ]

  const libraryLinks = [
    { to: `/channel/${user?.username || ""}`, icon: User, label: "Your Channel" },
    { to: "/history", icon: Clock, label: "Watch History" },
    { to: "/liked-videos", icon: Heart, label: "Liked Videos" },
    { to: "/playlists", icon: ListVideo, label: "Playlists" },
  ]

  const creatorLinks = [
    { to: "/dashboard", icon: LayoutDashboard, label: "Creator Studio" },
    { to: "/upload", icon: Upload, label: "Upload Video" },
  ]

  return (
    <div className="flex h-full flex-col gap-2 overflow-y-auto px-3 py-4">
      <div className="flex flex-col gap-1">
        {mainLinks.map((item) => (
          <SidebarLink key={item.to} {...item} collapsed={collapsed} onClick={onNavigate} />
        ))}
      </div>

      <Separator className="my-2" />

      {!collapsed && (
        <p className="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground/70">
          Library
        </p>
      )}
      <div className="flex flex-col gap-1">
        {libraryLinks.map((item) => (
          <SidebarLink key={item.to} {...item} collapsed={collapsed} onClick={onNavigate} />
        ))}
      </div>

      <Separator className="my-2" />

      {!collapsed && (
        <p className="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground/70">
          Creator
        </p>
      )}
      <div className="flex flex-col gap-1">
        {creatorLinks.map((item) => (
          <SidebarLink key={item.to} {...item} collapsed={collapsed} onClick={onNavigate} />
        ))}
      </div>
    </div>
  )
}

export function Sidebar({ collapsed, mobileOpen, onCloseMobile }) {
  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 border-r border-border bg-background transition-all duration-200 lg:block",
          collapsed ? "w-[72px]" : "w-60"
        )}
      >
        <div className="sticky top-16 h-[calc(100vh-4rem)]">
          <SidebarContent collapsed={collapsed} />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-background shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <Logo />
              <Button
                variant="ghost"
                size="icon"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <SidebarContent onNavigate={onCloseMobile} />
            </div>
          </aside>
        </div>
      )}
    </>
  )
}
