import {
  FileTextIcon,
  GraduationCapIcon,
  HouseIcon,
  PlayIcon,
  UserRoundIcon,
} from "@comwit/ui/icons";
import type { AppTab } from "@/lib/components/ui/tab-bar";

/**
 * 하단 탭은 여기 한 곳에서만 정한다. layout/client.tsx 가 <AppShell tabs={APP_TABS}> 로 넘긴다.
 * 순서가 탭 순서이자 넘어가는 방향이다. 탭마다 src/app/(app)/(top-level)/ 아래에 page.tsx 가 있어야 한다.
 */
export const APP_TABS: readonly AppTab[] = [
  { href: "/", label: "홈", icon: HouseIcon },
  { href: "/courses", label: "강의", icon: PlayIcon },
  { href: "/products", label: "자료", icon: FileTextIcon },
  { href: "/account/courses", label: "내 강의실", icon: GraduationCapIcon },
  { href: "/account", label: "마이페이지", icon: UserRoundIcon },
];
