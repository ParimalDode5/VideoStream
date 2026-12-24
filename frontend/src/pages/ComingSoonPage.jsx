import { Link } from "react-router-dom"
import { ArrowLeft, Layers } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function ComingSoonPage({ title, phase }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center py-16 text-center">
      <Card className="w-full border-border/80">
        <CardHeader className="items-center space-y-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15 text-primary">
            <Layers className="h-6 w-6" />
          </div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>
            Scheduled for <span className="font-medium text-foreground">{phase}</span>. Phase 1
            focuses on layout, navigation, search, and authentication.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="secondary">
            <Link to="/">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Home</span>
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
