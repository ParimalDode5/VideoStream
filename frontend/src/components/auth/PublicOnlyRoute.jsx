import { Navigate, Outlet } from "react-router-dom"
import { useCurrentUser } from "@/hooks/useAuth"
import { FullPageLoader } from "@/components/shared/FullPageLoader"

export function PublicOnlyRoute() {
  const { data: user, isLoading } = useCurrentUser()

  if (isLoading) {
    return <FullPageLoader />
  }

  if (user) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
