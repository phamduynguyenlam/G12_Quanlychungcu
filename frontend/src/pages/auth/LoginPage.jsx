import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isMockApi } from '../../api/apiBaseUrl.js';
import { verifyBasicAuth } from '../../api/authApi.js';
import { useAuth } from '../../hooks/useAuth.js';
import { isNonEmptyString } from '../../utils/validators.js';

const ROLES = ['ADMIN', 'MANAGER', 'RESIDENT'];

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [role, setRole] = useState('ADMIN');
  const [touched, setTouched] = useState({ username: false, password: false });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const errors = useMemo(() => {
    const next = {};

    if (!isNonEmptyString(username)) next.username = 'Vui lòng nhập username.';
    else if (username.trim().length < 3) next.username = 'Username tối thiểu 3 ký tự.';
    else if (/\s/.test(username)) next.username = 'Username không được chứa khoảng trắng.';

    if (!isNonEmptyString(password)) next.password = 'Vui lòng nhập mật khẩu.';
    else if (password.trim().length < 6) next.password = 'Mật khẩu tối thiểu 6 ký tự.';

    return next;
  }, [password, username]);

  const canSubmit = useMemo(() => Object.keys(errors).length === 0, [errors]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-slate-900">BlueMoon</h2>
          <p className="text-sm text-slate-500">Quản lý chung cư</p>
        </div>

        {formError ? (
          <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {formError}
          </div>
        ) : null}

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setFormError('');
            setTouched({ username: true, password: true });

            if (!canSubmit) {
              setFormError('Vui lòng kiểm tra lại thông tin đăng nhập.');
              return;
            }

            const trimmedUsername = username.trim();
            const trimmedPassword = password.trim();
            const basicHeader = `Basic ${window.btoa(`${trimmedUsername}:${trimmedPassword}`)}`;

            setSubmitting(true);
            try {
              // When connecting to backend, verify credentials first (avoid storing invalid auth)
              if (!isMockApi()) {
                await verifyBasicAuth(basicHeader);
              }

              login({ username: trimmedUsername, role, password: trimmedPassword });
              navigate('/dashboard', { replace: true });
            } catch {
              setFormError('Sai username/password (backend trả 401) hoặc backend chưa chạy.');
            } finally {
              setSubmitting(false);
            }
          }}
        >
          <div className="mb-4">
            <label className="mb-2 block text-sm font-medium text-slate-700">Tên đăng nhập</label>
            <input
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-slate-900"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, username: true }))}
              placeholder="Username"
            />
            {touched.username && errors.username ? (
              <div className="mt-1 text-xs text-red-600">{errors.username}</div>
            ) : null}
          </div>

          <div className="mb-4">
            <label className="mb-2 block text-sm font-medium text-slate-700">Mật khẩu</label>
            <input
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-slate-900"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, password: true }))}
              type="password"
              placeholder="Password"
            />
            {touched.password && errors.password ? (
              <div className="mt-1 text-xs text-red-600">{errors.password}</div>
            ) : null}
          </div>

          <div className="mb-6">
            <label className="mb-2 block text-sm font-medium text-slate-700">Vai trò (tạm)</label>
            <select
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-slate-900"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <div className="mt-2 text-xs text-slate-500">
              Backend hiện gán role theo user in-memory (admin/manager/resident). Role dropdown chỉ để hiển thị UI.
            </div>
          </div>

          <button
            className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
            type="submit"
            disabled={!canSubmit || submitting}
          >
            {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <div className="mt-4 text-xs text-slate-500">
          API:{' '}
          <span className="font-mono">
            {isMockApi() ? 'http://localhost:3001' : 'http://localhost:8080/api'}
          </span>
        </div>
      </div>
    </div>
  );
}

