import { useAuth } from '../../hooks/useAuth.js';

export default function ProfilePage() {
  const { auth } = useAuth();
  return (
    <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <h1 className="text-2xl font-bold text-slate-900">Tài khoản</h1>
      <div className="mt-4 space-y-2 text-sm">
        <div>
          <span className="text-slate-500">Username:</span>{' '}
          <span className="font-medium text-slate-900">{auth?.username}</span>
        </div>
        <div>
          <span className="text-slate-500">Role:</span>{' '}
          <span className="font-medium text-slate-900">{auth?.role}</span>
        </div>
      </div>
    </div>
  );
}

