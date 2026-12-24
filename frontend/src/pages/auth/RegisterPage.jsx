import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Camera, Eye, EyeOff, ImagePlus, Loader2, UserPlus, X } from "lucide-react"
import { useRegister } from "@/hooks/useAuth"
import { Logo } from "@/components/shared/Logo"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export function RegisterPage() {
  const [fullName, setFullName] = useState("")
  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)

  const [avatarFile, setAvatarFile] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState("")
  const [coverFile, setCoverFile] = useState(null)
  const [coverPreview, setCoverPreview] = useState("")

  const [formError, setFormError] = useState("")
  const { mutate: register, isPending } = useRegister()

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview)
      if (coverPreview) URL.revokeObjectURL(coverPreview)
    }
  }, [avatarPreview, coverPreview])

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (avatarPreview) URL.revokeObjectURL(avatarPreview)
    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
  }

  const handleCoverChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (coverPreview) URL.revokeObjectURL(coverPreview)
    setCoverFile(file)
    setCoverPreview(URL.createObjectURL(file))
  }

  const clearCover = () => {
    if (coverPreview) URL.revokeObjectURL(coverPreview)
    setCoverFile(null)
    setCoverPreview("")
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setFormError("")

    if (!fullName.trim() || !username.trim() || !email.trim() || !password) {
      setFormError("Full name, username, email, and password are required.")
      return
    }
    if (!avatarFile) {
      setFormError("Please upload a profile avatar image.")
      return
    }

    const formData = new FormData()
    formData.append("fullName", fullName.trim())
    formData.append("username", username.trim().toLowerCase())
    formData.append("email", email.trim().toLowerCase())
    formData.append("password", password)
    formData.append("avatar", avatarFile)
    if (coverFile) {
      formData.append("coverImage", coverFile)
    }

    register(formData)
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(225,29,72,0.12),transparent_55%)]" />

      <div className="relative z-10 mb-6">
        <Logo />
      </div>

      <Card className="relative z-10 w-full max-w-lg border-border/80 bg-card/95 backdrop-blur-sm shadow-2xl">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold tracking-tight">Create your account</CardTitle>
          <CardDescription>
            Join VideoStream to watch videos, subscribe to creators, and publish your own content
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-5">
            {formError && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {formError}
              </div>
            )}

            {/* Cover & Avatar Upload Preview */}
            <div className="space-y-3">
              <div className="relative h-28 w-full overflow-hidden rounded-xl border border-dashed border-border bg-secondary/40">
                {coverPreview ? (
                  <>
                    <img
                      src={coverPreview}
                      alt="Cover preview"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={clearCover}
                      className="absolute right-2 top-2 rounded-full bg-black/70 p-1 text-white hover:bg-black cursor-pointer"
                      aria-label="Remove cover image"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <label
                    htmlFor="coverImage"
                    className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <ImagePlus className="h-5 w-5" />
                    <span>Upload cover banner (optional)</span>
                  </label>
                )}
                <input
                  id="coverImage"
                  type="file"
                  accept="image/*"
                  onChange={handleCoverChange}
                  disabled={isPending}
                  className="hidden"
                />
              </div>

              <div className="flex items-center gap-4">
                <label
                  htmlFor="avatar"
                  className="group relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-border bg-secondary/60 transition hover:border-primary"
                >
                  {avatarPreview ? (
                    <img
                      src={avatarPreview}
                      alt="Avatar preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Camera className="h-5 w-5 text-muted-foreground group-hover:text-primary" />
                  )}
                  <input
                    id="avatar"
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    disabled={isPending}
                    className="hidden"
                  />
                </label>
                <div className="space-y-0.5">
                  <Label htmlFor="avatar" className="cursor-pointer">
                    Profile Avatar <span className="text-primary">*</span>
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {avatarFile ? avatarFile.name : "Required. JPG, PNG or WEBP."}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Alex Rivera"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  disabled={isPending}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  type="text"
                  placeholder="alexrivera"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  disabled={isPending}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="alex@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                disabled={isPending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a strong password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  disabled={isPending}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Creating account...</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  <span>Create account</span>
                </>
              )}
            </Button>

            <p className="text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link to="/login" className="font-medium text-primary hover:underline">
                Sign in
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
