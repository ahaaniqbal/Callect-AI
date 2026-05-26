'use client'
import './globals.css'
import { useState, useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Sidebar from '@/components/dashboard/Sidebar'
import Topbar from '@/components/dashboard/Topbar'
import { ToastProvider } from '@/lib/toast'
import { AuthProvider, RequireAuth, useAuth } from '@/lib/auth'
import { OrgProvider, useOrg } from '@/lib/org'
import { NotificationProvider } from '@/lib/notifications'
import GlobalSearch from '@/components/common/GlobalSearch'

const AUTHLESS_PATHS = ['/login', '/signup']
const ONBOARDING_PATH = '/onboarding'

function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { session, loading: authLoading } = useAuth()
  const { currentOrg, loading: orgLoading } = useOrg()
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [dark, setDark] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('theme')
    if (saved === 'dark') setDark(true)
    document.documentElement.classList.toggle('dark', saved === 'dark')
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  const toggleTheme = () => {
    setDark(d => {
      const next = !d
      localStorage.setItem('theme', next ? 'dark' : 'light')
      return next
    })
  }

  // Redirect to onboarding if not done
  useEffect(() => {
    if (authLoading || orgLoading) return
    if (!session) return
    if (pathname === ONBOARDING_PATH || AUTHLESS_PATHS.includes(pathname)) return
    if (currentOrg && !currentOrg.onboarded) router.replace(ONBOARDING_PATH)
  }, [session, currentOrg, pathname, router, authLoading, orgLoading])

  const isAuthless = AUTHLESS_PATHS.includes(pathname)
  const isOnboarding = pathname === ONBOARDING_PATH

  if (isAuthless) {
    return <main>{children}</main>
  }

  if (isOnboarding) {
    return <RequireAuth>{children}</RequireAuth>
  }

  return (
    <RequireAuth>
      <NotificationProvider>
        <GlobalSearch />
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className={`flex-1 flex flex-col min-h-screen transition-all duration-200 ${sidebarOpen ? 'lg:ml-[248px]' : 'ml-0'}`}>
          <Topbar
            dark={dark}
            onToggleTheme={toggleTheme}
            onToggleSidebar={() => setSidebarOpen(o => !o)}
          />
          <main className="flex-1 p-6 animate-fade-in">{children}</main>
        </div>
      </NotificationProvider>
    </RequireAuth>
  )
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>LoanRecovery AI — Dashboard</title>
        <meta name="description" content="AI-powered loan recovery management" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
      </head>
      <body className="bg-[var(--bg)] text-[var(--text)] min-h-screen flex">
        <ToastProvider>
          <AuthProvider>
            <OrgProvider>
              <Shell>{children}</Shell>
            </OrgProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  )
}
