import { Outlet, createFileRoute } from '@tanstack/react-router'
import { GoogleOAuthProvider } from '@react-oauth/google'

// Google's sign-in script is loaded only on the pages that offer Google
// sign-in. The provider lives in this layout, not in each page, so moving
// between /login and /register does not reload and re-run the script.
export const Route = createFileRoute('/_auth')({
  component: AuthRoutes,
})

function AuthRoutes() {
  return (
    <GoogleOAuthProvider clientId={import.meta.env.VITE_CLIENT_ID}>
      <Outlet />
    </GoogleOAuthProvider>
  )
}
