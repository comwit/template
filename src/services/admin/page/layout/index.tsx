import { redirect } from 'next/navigation'
import { adminRoutes } from '@/lib/admin-routes'
import { adminUser } from '@/services/admin/api/user'
import { AdminLayoutClient } from './client'
import { getAdminServerSession } from '@/server/auth/admin'

/** Authenticate before seeding user state or rendering any console chrome. */
export async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminServerSession()
  if (!session?.user || session.user.role !== 'admin' || session.user.banned) {
    redirect(adminRoutes.login)
  }
  const initialUser = await adminUser.getMe()
  if (!initialUser) redirect(adminRoutes.login)
  return (
    <AdminLayoutClient initialUser={initialUser}>{children}</AdminLayoutClient>
  )
}
