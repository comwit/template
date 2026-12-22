import { redirect } from 'next/navigation'
import { adminRoutes } from '@/lib/admin-routes'
import { adminUser } from '@/services/admin/api/user'
import { AdminLayoutClient } from './client'

/** Only the protected (dashboard) route group renders this session boundary.
 * TODO(auth-setup): replace mock getMe and enforce the admin session, role and ban here.
 */
export async function AdminLayout({ children }: { children: React.ReactNode }) {
  const initialUser = await adminUser.getMe()
  if (!initialUser) redirect(adminRoutes.login)
  return (
    <AdminLayoutClient initialUser={initialUser}>{children}</AdminLayoutClient>
  )
}
