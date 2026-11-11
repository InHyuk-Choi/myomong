import { isAdmin } from '@/lib/auth';
import { getAllWins, getTables, getAdminView, getSettings } from '@/lib/data';
import AdminClient from './AdminClient';
import LoginForm from './LoginForm';

export const dynamic = 'force-dynamic';

export default async function AdminPage({ params }) {
  const { slug } = await params;
  const loggedIn = await isAdmin();

  if (!loggedIn) {
    return (
      <div className="shell">
        <div className="card">
          <h1 style={{ fontSize: 18 }}>관리자 로그인</h1>
          <LoginForm slug={slug} />
        </div>
      </div>
    );
  }

  let tables = [], wins = [], fan = { viewers: [] }, settings = {};
  try {
    [tables, wins, fan, settings] = await Promise.all([
      getTables(), getAllWins(), getAdminView(), getSettings(),
    ]);
  } catch (e) {
    return (
      <div className="shell">
        <div className="card msg err">
          데이터를 불러오지 못했어요: {String(e.message || e)}
        </div>
      </div>
    );
  }

  return (
    <div className="shell">
      <AdminClient
        slug={slug}
        tables={tables}
        wins={wins}
        viewers={fan.viewers}
        settings={settings}
      />
    </div>
  );
}
