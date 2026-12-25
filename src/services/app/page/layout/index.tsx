import { connection } from 'next/server'
import { sampleShop } from '@/lib/shop-mode'
import { user } from '@/services/app/state/source'
import { AppLayoutClient } from './client'

/**
 * Await basic user data below the parent App Router Suspense(fallback=null).
 * Read the installed shop authentication session through getMe (the sample shop returns its sample visitor).
 * Load separate member/business tables lazily through separate queries, without awaiting them here.
 */
export async function AppLayout({ children }: { children: React.ReactNode }) {
  // 견본은 세션을 읽지 않아 화면이 빌드 때 만들어진다. 이벤트 기간과 띠 안내는 오늘을 기준으로 하므로,
  // 실제 상점처럼 요청 때 그려 첫 응답에 그날의 배너와 상품이 들어가게 한다.
  if (sampleShop) await connection()
  const initialUser = await user.getMe()
  return <AppLayoutClient initialUser={initialUser}>{children}</AppLayoutClient>
}
