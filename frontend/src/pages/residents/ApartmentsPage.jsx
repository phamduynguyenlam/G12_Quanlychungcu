import React, { useEffect, useMemo, useState } from 'react';
import {
  createApartment,
  deleteApartment,
  fetchApartments,
  updateApartment,
} from '../../api/apartmentsApi.js';
import { useAuth } from '../../hooks/useAuth.js';
import { isNonEmptyString } from '../../utils/validators.js';

const STATUSES = ['VACANT', 'OCCUPIED'];

function validateApartment(form) {
  const errors = {};
  if (!isNonEmptyString(form.apartmentNumber)) errors.apartmentNumber = 'Mã căn hộ là bắt buộc.';
  if (!isNonEmptyString(form.status) || !STATUSES.includes(form.status))
    errors.status = 'Trạng thái không hợp lệ.';
  if (form.area !== '' && Number.isNaN(Number(form.area))) errors.area = 'Diện tích phải là số.';
  return errors;
}

export default function ApartmentsPage() {
  const { auth } = useAuth();
  const canWrite = auth?.role === 'ADMIN';

  const [apartments, setApartments] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [createTouched, setCreateTouched] = useState({});
  const [createStatus, setCreateStatus] = useState({ submitting: false, error: '', success: '' });
  const [createForm, setCreateForm] = useState({
    apartmentNumber: '',
    building: '',
    floor: '',
    area: '',
    status: 'VACANT',
  });

  const [editId, setEditId] = useState(null);
  const [editTouched, setEditTouched] = useState({});
  const [editStatus, setEditStatus] = useState({ submitting: false, error: '' });
  const [editForm, setEditForm] = useState({
    apartmentNumber: '',
    building: '',
    floor: '',
    area: '',
    status: 'VACANT',
  });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchApartments();
        if (!cancelled) setApartments(data);
      } catch (e) {
        if (cancelled) return;
        const status = e?.response?.status;
        if (status === 401) setError('401 Unauthorized: hãy đăng xuất và đăng nhập lại (Basic Auth).');
        else setError('Không tải được căn hộ. Kiểm tra backend và baseURL.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return apartments;
    return apartments.filter((a) => {
      const fields = [a.apartmentNumber, a.building, a.floor, a.status];
      return fields.some((f) => String(f || '').toLowerCase().includes(q));
    });
  }, [apartments, query]);

  const createErrors = useMemo(() => validateApartment(createForm), [createForm]);
  const canSubmitCreate = useMemo(() => Object.keys(createErrors).length === 0, [createErrors]);

  const editErrors = useMemo(() => validateApartment(editForm), [editForm]);
  const canSubmitEdit = useMemo(() => Object.keys(editErrors).length === 0, [editErrors]);

  if (loading) return <div className="text-slate-600">Đang tải căn hộ...</div>;
  if (error) return <div className="rounded-md bg-red-50 p-4 text-sm text-red-700">{error}</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Căn hộ</h1>
          <p className="mt-1 text-sm text-slate-500">Backend: endpoint `/apartments`.</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            className="w-72 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
            placeholder="Tìm theo mã căn hộ / tòa / trạng thái..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {canWrite ? (
            <button
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              onClick={() => {
                setCreateStatus({ submitting: false, error: '', success: '' });
                setCreateOpen((v) => !v);
              }}
            >
              + Thêm căn hộ
            </button>
          ) : null}
        </div>
      </div>

      {createOpen && canWrite ? (
        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Tạo căn hộ</h2>
              <p className="mt-1 text-sm text-slate-500">POST `/apartments` (ADMIN).</p>
            </div>
            <button
              className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
              onClick={() => setCreateOpen(false)}
            >
              Đóng
            </button>
          </div>

          {createStatus.error ? (
            <div className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {createStatus.error}
            </div>
          ) : null}
          {createStatus.success ? (
            <div className="mb-3 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              {createStatus.success}
            </div>
          ) : null}

          <form
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
            onSubmit={async (e) => {
              e.preventDefault();
              setCreateTouched({
                apartmentNumber: true,
                building: true,
                floor: true,
                area: true,
                status: true,
              });

              if (!canSubmitCreate) {
                setCreateStatus({
                  submitting: false,
                  error: 'Vui lòng kiểm tra lại các trường bị lỗi.',
                  success: '',
                });
                return;
              }

              setCreateStatus({ submitting: true, error: '', success: '' });
              try {
                const payload = {
                  apartmentNumber: createForm.apartmentNumber.trim(),
                  building: createForm.building.trim() || null,
                  floor: createForm.floor.trim() || null,
                  area: createForm.area === '' ? null : Number(createForm.area),
                  status: createForm.status,
                };

                const created = await createApartment(payload);
                setApartments((prev) => [created, ...prev]);
                setCreateStatus({ submitting: false, error: '', success: 'Tạo căn hộ thành công.' });
                setCreateForm({ apartmentNumber: '', building: '', floor: '', area: '', status: 'VACANT' });
                setCreateTouched({});
              } catch (err) {
                const status = err?.response?.status;
                if (status === 401 || status === 403) {
                  setCreateStatus({ submitting: false, error: 'Không có quyền (cần ADMIN).', success: '' });
                } else {
                  setCreateStatus({
                    submitting: false,
                    error: 'Không tạo được căn hộ. Kiểm tra backend/log.',
                    success: '',
                  });
                }
              }
            }}
          >
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Mã căn hộ *</label>
              <input
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={createForm.apartmentNumber}
                onChange={(e) => setCreateForm((f) => ({ ...f, apartmentNumber: e.target.value }))}
                onBlur={() => setCreateTouched((t) => ({ ...t, apartmentNumber: true }))}
                placeholder="A101"
              />
              {createTouched.apartmentNumber && createErrors.apartmentNumber ? (
                <div className="mt-1 text-xs text-red-600">{createErrors.apartmentNumber}</div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Trạng thái *</label>
              <select
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={createForm.status}
                onChange={(e) => setCreateForm((f) => ({ ...f, status: e.target.value }))}
                onBlur={() => setCreateTouched((t) => ({ ...t, status: true }))}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              {createTouched.status && createErrors.status ? (
                <div className="mt-1 text-xs text-red-600">{createErrors.status}</div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Tòa</label>
              <input
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={createForm.building}
                onChange={(e) => setCreateForm((f) => ({ ...f, building: e.target.value }))}
                placeholder="A"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Tầng</label>
              <input
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={createForm.floor}
                onChange={(e) => setCreateForm((f) => ({ ...f, floor: e.target.value }))}
                placeholder="1"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Diện tích</label>
              <input
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={createForm.area}
                onChange={(e) => setCreateForm((f) => ({ ...f, area: e.target.value }))}
                onBlur={() => setCreateTouched((t) => ({ ...t, area: true }))}
                placeholder="75.5"
                inputMode="decimal"
              />
              {createTouched.area && createErrors.area ? (
                <div className="mt-1 text-xs text-red-600">{createErrors.area}</div>
              ) : null}
            </div>

            <div className="md:col-span-2 flex items-center justify-end gap-2">
              <button
                type="button"
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                onClick={() => {
                  setCreateForm({ apartmentNumber: '', building: '', floor: '', area: '', status: 'VACANT' });
                  setCreateTouched({});
                  setCreateStatus({ submitting: false, error: '', success: '' });
                }}
              >
                Reset
              </button>
              <button
                type="submit"
                disabled={createStatus.submitting}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {createStatus.submitting ? 'Đang tạo...' : 'Tạo căn hộ'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="min-w-full text-sm">
          <thead className="text-left text-slate-500">
            <tr>
              <th className="px-4 py-3">Mã căn hộ</th>
              <th className="px-4 py-3">Tòa</th>
              <th className="px-4 py-3">Tầng</th>
              <th className="px-4 py-3 text-right">Diện tích</th>
              <th className="px-4 py-3">Trạng thái</th>
              {canWrite ? <th className="px-4 py-3 text-right">Thao tác</th> : null}
            </tr>
          </thead>
          <tbody>
            {filtered.map((a) => (
              <tr key={a.id} className="border-t border-slate-100">
                <td className="px-4 py-3 font-medium text-slate-900">{a.apartmentNumber}</td>
                <td className="px-4 py-3">{a.building}</td>
                <td className="px-4 py-3">{a.floor}</td>
                <td className="px-4 py-3 text-right">
                  {a.area == null ? '' : Number(a.area).toLocaleString('vi-VN')}
                </td>
                <td className="px-4 py-3">{a.status}</td>
                {canWrite ? (
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        onClick={() => {
                          setEditId(a.id);
                          setEditStatus({ submitting: false, error: '' });
                          setEditTouched({});
                          setEditForm({
                            apartmentNumber: a.apartmentNumber || '',
                            building: a.building || '',
                            floor: a.floor || '',
                            area: a.area == null ? '' : String(a.area),
                            status: a.status || 'VACANT',
                          });
                        }}
                      >
                        Sửa
                      </button>
                      <button
                        className="rounded-md border border-red-300 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                        onClick={async () => {
                          if (!window.confirm(`Xóa căn hộ ${a.apartmentNumber}?`)) return;
                          try {
                            await deleteApartment(a.id);
                            setApartments((prev) => prev.filter((x) => x.id !== a.id));
                          } catch (err) {
                            const status = err?.response?.status;
                            if (status === 401 || status === 403) alert('Không có quyền (cần ADMIN).');
                            else alert('Không xóa được. Có thể đang có dữ liệu liên quan.');
                          }
                        }}
                      >
                        Xóa
                      </button>
                    </div>
                  </td>
                ) : null}
              </tr>
            ))}
            {!filtered.length ? (
              <tr>
                <td className="px-4 py-4 text-slate-500" colSpan={canWrite ? 6 : 5}>
                  Không có dữ liệu.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {editId && canWrite ? (
        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Sửa căn hộ</h2>
              <p className="mt-1 text-sm text-slate-500">PUT `/apartments/{'{id}'}` (ADMIN).</p>
            </div>
            <button
              className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
              onClick={() => setEditId(null)}
            >
              Đóng
            </button>
          </div>

          {editStatus.error ? (
            <div className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {editStatus.error}
            </div>
          ) : null}

          <form
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
            onSubmit={async (e) => {
              e.preventDefault();
              setEditTouched({
                apartmentNumber: true,
                building: true,
                floor: true,
                area: true,
                status: true,
              });

              if (!canSubmitEdit) {
                setEditStatus({ submitting: false, error: 'Vui lòng kiểm tra lại các trường bị lỗi.' });
                return;
              }

              setEditStatus({ submitting: true, error: '' });
              try {
                const payload = {
                  apartmentNumber: editForm.apartmentNumber.trim(),
                  building: editForm.building.trim() || null,
                  floor: editForm.floor.trim() || null,
                  area: editForm.area === '' ? null : Number(editForm.area),
                  status: editForm.status,
                };

                const updated = await updateApartment(editId, payload);
                setApartments((prev) => prev.map((x) => (x.id === editId ? updated : x)));
                setEditId(null);
              } catch (err) {
                const status = err?.response?.status;
                if (status === 401 || status === 403)
                  setEditStatus({ submitting: false, error: 'Không có quyền (cần ADMIN).' });
                else setEditStatus({ submitting: false, error: 'Không cập nhật được. Kiểm tra backend/log.' });
              }
            }}
          >
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Mã căn hộ *</label>
              <input
                className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none"
                value={editForm.apartmentNumber}
                disabled
                readOnly
              />
              {editTouched.apartmentNumber && editErrors.apartmentNumber ? (
                <div className="mt-1 text-xs text-red-600">{editErrors.apartmentNumber}</div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Trạng thái *</label>
              <select
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={editForm.status}
                onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              {editTouched.status && editErrors.status ? (
                <div className="mt-1 text-xs text-red-600">{editErrors.status}</div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Tòa</label>
              <input
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={editForm.building}
                onChange={(e) => setEditForm((f) => ({ ...f, building: e.target.value }))}
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Tầng</label>
              <input
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={editForm.floor}
                onChange={(e) => setEditForm((f) => ({ ...f, floor: e.target.value }))}
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Diện tích</label>
              <input
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={editForm.area}
                onChange={(e) => setEditForm((f) => ({ ...f, area: e.target.value }))}
                onBlur={() => setEditTouched((t) => ({ ...t, area: true }))}
                inputMode="decimal"
              />
              {editTouched.area && editErrors.area ? (
                <div className="mt-1 text-xs text-red-600">{editErrors.area}</div>
              ) : null}
            </div>

            <div className="md:col-span-2 flex items-center justify-end gap-2">
              <button
                type="button"
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                onClick={() => setEditId(null)}
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={editStatus.submitting}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {editStatus.submitting ? 'Đang lưu...' : 'Lưu'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

