import type { Metadata } from 'next';
import { ProfilePage } from '@views/profile';

// 회원은 검색 노출을 전제로 가입하지 않았으므로 회원 페이지는 검색에 올리지 않음. 링크는 따라가도 됨
export const metadata: Metadata = { robots: { index: false, follow: true } };

export default async function Page({ params }: PageProps<'/feed/users/[userId]'>) {
  const { userId } = await params;
  return <ProfilePage key={userId} userId={userId} />;
}
