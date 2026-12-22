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
        <CardTitle>Share a link</CardTitle>
        <CardDescription>
          This site is only in this browser. Sign in to send a link that others
          can open and look things up in.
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
