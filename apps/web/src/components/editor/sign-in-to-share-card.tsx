import { Link } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

export function SignInToShareCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Share</CardTitle>
        <CardDescription>
          Sign in to get a link that lets other people look things up.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Link to="/sign-in" className={buttonVariants({ variant: "outline" })}>
          Sign in to share
        </Link>
      </CardContent>
    </Card>
  )
}
