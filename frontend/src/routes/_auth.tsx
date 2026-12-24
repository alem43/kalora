import { Outlet, createFileRoute } from '@tanstack/react-router'
import { GoogleOAuthProvider } from '@react-oauth/google'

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
