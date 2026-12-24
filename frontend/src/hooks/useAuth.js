import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { getCurrentUser, loginUser, logoutUser, registerUser } from "@/api/auth.api"
import { getErrorMessage } from "@/lib/utils"

export const CURRENT_USER_QUERY_KEY = ["currentUser"]

export function useCurrentUser() {
  return useQuery({
    queryKey: CURRENT_USER_QUERY_KEY,
    queryFn: getCurrentUser,
    retry: false,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })
}

export function useLogin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: loginUser,
    onSuccess: (response) => {
      const user = response?.data?.user
      if (user) {
        queryClient.setQueryData(CURRENT_USER_QUERY_KEY, user)
      } else {
        queryClient.invalidateQueries({ queryKey: CURRENT_USER_QUERY_KEY })
      }
      toast.success("Welcome back!", {
        description: user?.fullName ? `Signed in as ${user.fullName}` : undefined,
      })
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Invalid credentials. Please try again."))
    },
  })
}

export function useRegister() {
  const navigate = useNavigate()

  return useMutation({
    mutationFn: registerUser,
    onSuccess: () => {
      toast.success("Account created successfully!", {
        description: "You can now sign in with your credentials.",
      })
      navigate("/login", { replace: true })
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Registration failed. Please check your details."))
    },
  })
}

export function useLogout() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: logoutUser,
    onSuccess: () => {
      queryClient.setQueryData(CURRENT_USER_QUERY_KEY, null)
      queryClient.clear()
      toast.success("Signed out successfully")
      navigate("/login", { replace: true })
    },
    onError: (error) => {
      // Even if cookie already expired, clear local auth state
      queryClient.setQueryData(CURRENT_USER_QUERY_KEY, null)
      queryClient.clear()
      toast.error(getErrorMessage(error, "Could not sign out cleanly."))
      navigate("/login", { replace: true })
    },
  })
}
