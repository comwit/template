import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { sampleCourse } from '@/lib/course-mode'
import { adminRoutes } from '@/lib/admin-routes'
import { adminUser } from '@/services/admin/api/user'
import { AdminLayoutClient } from './client'
import { getAdminServerSession } from '@/server/auth/admin'

/** Authenticate before seeding user state or rendering any console chrome. */
export async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (sampleCourse) {
    // 견본 플랫폼에는 DB가 없어 세션을 읽을 수 없다. 로그인 주소가 연결 방법을 보여 준다.
    // 한글 관리자 주소로 보내는 redirect 는 정적 생성에서 실패하므로 요청 시점으로 미룬다.
    await connection()
    redirect(adminRoutes.login)
  }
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
