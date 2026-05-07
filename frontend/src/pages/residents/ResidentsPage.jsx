import React, { useEffect, useMemo, useState } from 'react';
import { createResident, deleteResident, fetchResidents, updateResident } from '../../api/residentsApi.js';
import { fetchApartments } from '../../api/apartmentsApi.js';
import { useAuth } from '../../hooks/useAuth.js';
import {
  isDateInFuture,
  isNonEmptyString,
  isPositiveInteger,
  isValidEmail,
  isValidIdCard,
  isValidISODate,
  isValidVietnamPhone,
} from '../../utils/validators.js';

const GENDERS = ['Nam', 'Nữ', 'Khác'];
const RELATIONSHIPS = ['CHU_HO', 'VO_CHONG', 'CON_CAI', 'KHACH_THUE'];

function validateResident(form, existingResidents, { isEdit = false } = {}) {
  const errors = {};

  if (!isPositiveInteger(form.apartmentId)) errors.apartmentId = 'Apartment ID phải là số nguyên dương.';
  if (!isNonEmptyString(form.fullName)) errors.fullName = 'Họ tên là bắt buộc.';

  if (!isValidISODate(form.dateOfBirth)) errors.dateOfBirth = 'Ngày sinh phải đúng định dạng YYYY-MM-DD.';
  else if (isDateInFuture(form.dateOfBirth)) errors.dateOfBirth = 'Ngày sinh không hợp lệ (ở tương lai).';

  if (!GENDERS.includes(form.gender)) errors.gender = 'Giới tính không hợp lệ.';
  if (!isValidIdCard(form.idCard)) errors.idCard = 'CCCD/CMND phải là 9–12 chữ số.';
  if (!isValidVietnamPhone(form.phone)) errors.phone = 'SĐT phải gồm 10 chữ số, bắt đầu bằng 0.';
  if (!isValidEmail(form.email)) errors.email = 'Email không đúng định dạng.';
  if (!RELATIONSHIPS.includes(form.relationship)) errors.relationship = 'Quan hệ không hợp lệ.';

  const idCardNormalized = String(form.idCard || '').trim();
  if (idCardNormalized && !isEdit) {
    const existed = existingResidents.some((r) => String(r?.idCard || '').trim() === idCardNormalized);
    if (existed) errors.idCard = 'CCCD/CMND đã tồn tại.';
  }

  return errors;
}

function toResidentForm(resident) {
  return {
    apartmentId: resident?.apartmentId ?? '',
    fullName: resident?.fullName ?? '',
    dateOfBirth: resident?.dateOfBirth ?? '',
    gender: resident?.gender ?? 'Nam',
    idCard: resident?.idCard ?? '',
    phone: resident?.phone ?? '',
    email: resident?.email ?? '',
    relationship: resident?.relationship ?? 'CHU_HO',
  };
}

export default function ResidentsPage() {
  const { auth } = useAuth();
  const canWrite = auth?.role === 'ADMIN';

  const [residents, setResidents] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [createStatus, setCreateStatus] = useState({ submitting: false, error: '', success: '' });
  const [createTouched, setCreateTouched] = useState({});
  const [createForm, setCreateForm] = useState({
    apartmentId: '',
    fullName: '',
    dateOfBirth: '',
    gender: 'Nam',
    idCard: '',
    phone: '',
    email: '',
    relationship: 'CHU_HO',
  });

  const [editId, setEditId] = useState(null);
  const [editStatus, setEditStatus] = useState({ submitting: false, error: '' });
  const [editTouched, setEditTouched] = useState({});
  const [editForm, setEditForm] = useState({
    apartmentId: '',
    fullName: '',
    dateOfBirth: '',
    gender: 'Nam',
    idCard: '',
    phone: '',
    email: '',
    relationship: 'CHU_HO',
  });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [resData, aptData] = await Promise.all([fetchResidents(), fetchApartments()]);
        if (!cancelled) {
          setResidents(resData);
          setApartments(aptData);
        }
      } catch (e) {
        if (cancelled) return;
        const status = e?.response?.status;
        if (status === 401) setError('401 Unauthorized: hãy đăng xuất và đăng nhập lại (Basic Auth).');
        else if (status === 403) setError('403 Forbidden: tài khoản không đủ quyền xem cư dân (ADMIN/MANAGER).');
        else setError('Không tải được cư dân. Kiểm tra backend và baseURL.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const createErrors = useMemo(() => validateResident(createForm, residents, { isEdit: false }), [createForm, residents]);
  const canSubmitCreate = useMemo(() => Object.keys(createErrors).length === 0, [createErrors]);

  const editErrors = useMemo(() => validateResident(editForm, residents, { isEdit: true }), [editForm, residents]);
  const canSubmitEdit = useMemo(() => Object.keys(editErrors).length === 0, [editErrors]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return residents;
    return residents.filter((r) => {
      const fields = [
        r.fullName,
        r.phone,
        r.email,
        r.idCard,
        String(r.apartmentId),
        r.apartmentNumber,
      ];
      return fields.some((f) => String(f || '').toLowerCase().includes(q));
    });
  }, [query, residents]);

  if (loading) return <div className="text-slate-600">Đang tải cư dân...</div>;
  if (error) return <div className="rounded-md bg-red-50 p-4 text-sm text-red-700">{error}</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Cư dân</h1>
          <p className="mt-1 text-sm text-slate-500">Backend: endpoint `/residents`.</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            className="w-72 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
            placeholder="Tìm theo tên / CCCD / căn hộ..."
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
              + Thêm cư dân
            </button>
          ) : null}
        </div>
      </div>

      {createOpen && canWrite ? (
        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Tạo cư dân</h2>
              <p className="mt-1 text-sm text-slate-500">
                POST `/residents/apartment/{'{apartmentId}'}` (ADMIN).
              </p>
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
                apartmentId: true,
                fullName: true,
                dateOfBirth: true,
                gender: true,
                idCard: true,
                phone: true,
                email: true,
                relationship: true,
              });

              if (!canSubmitCreate) {
                setCreateStatus({ submitting: false, error: 'Vui lòng kiểm tra lại các trường bị lỗi.', success: '' });
                return;
              }

              setCreateStatus({ submitting: true, error: '', success: '' });
              try {
                const apartmentId = Number(createForm.apartmentId);
                const payload = {
                  fullName: createForm.fullName.trim(),
                  dateOfBirth: createForm.dateOfBirth.trim(),
                  gender: createForm.gender,
                  idCard: String(createForm.idCard).trim(),
                  phone: String(createForm.phone).trim(),
                  email: createForm.email.trim(),
                  relationship: createForm.relationship,
                };

                const created = await createResident(apartmentId, payload);
                setResidents((prev) => [created, ...prev]);
                setCreateStatus({ submitting: false, error: '', success: 'Tạo cư dân thành công.' });
                setCreateForm({
                  apartmentId: '',
                  fullName: '',
                  dateOfBirth: '',
                  gender: 'Nam',
                  idCard: '',
                  phone: '',
                  email: '',
                  relationship: 'CHU_HO',
                });
                setCreateTouched({});
              } catch (err) {
                const status = err?.response?.status;
                if (status === 401 || status === 403) {
                  setCreateStatus({ submitting: false, error: 'Không có quyền (cần ADMIN).', success: '' });
                } else {
                  setCreateStatus({ submitting: false, error: 'Không tạo được cư dân. Kiểm tra backend/log.', success: '' });
                }
              }
            }}
          >
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Căn hộ *</label>
              <select
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={createForm.apartmentId}
                onChange={(e) => setCreateForm((f) => ({ ...f, apartmentId: e.target.value }))}
                onBlur={() => setCreateTouched((t) => ({ ...t, apartmentId: true }))}
              >
                <option value="">-- Chọn căn hộ --</option>
                {apartments.map((a) => (
                  <option key={a.id} value={String(a.id)}>
                    {a.apartmentNumber} (id: {a.id})
                  </option>
                ))}
              </select>
              {createTouched.apartmentId && createErrors.apartmentId ? (
                <div className="mt-1 text-xs text-red-600">{createErrors.apartmentId}</div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Họ tên *</label>
              <input
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={createForm.fullName}
                onChange={(e) => setCreateForm((f) => ({ ...f, fullName: e.target.value }))}
                onBlur={() => setCreateTouched((t) => ({ ...t, fullName: true }))}
                placeholder="Nguyễn Văn A"
              />
              {createTouched.fullName && createErrors.fullName ? (
                <div className="mt-1 text-xs text-red-600">{createErrors.fullName}</div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Ngày sinh (YYYY-MM-DD) *</label>
              <input
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={createForm.dateOfBirth}
                onChange={(e) => setCreateForm((f) => ({ ...f, dateOfBirth: e.target.value }))}
                onBlur={() => setCreateTouched((t) => ({ ...t, dateOfBirth: true }))}
                placeholder="1990-01-01"
              />
              {createTouched.dateOfBirth && createErrors.dateOfBirth ? (
                <div className="mt-1 text-xs text-red-600">{createErrors.dateOfBirth}</div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Giới tính *</label>
              <select
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={createForm.gender}
                onChange={(e) => setCreateForm((f) => ({ ...f, gender: e.target.value }))}
              >
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              {createTouched.gender && createErrors.gender ? (
                <div className="mt-1 text-xs text-red-600">{createErrors.gender}</div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">CCCD/CMND (9–12 số) *</label>
              <input
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={createForm.idCard}
                onChange={(e) => setCreateForm((f) => ({ ...f, idCard: e.target.value }))}
                onBlur={() => setCreateTouched((t) => ({ ...t, idCard: true }))}
                placeholder="012345678901"
                inputMode="numeric"
              />
              {createTouched.idCard && createErrors.idCard ? (
                <div className="mt-1 text-xs text-red-600">{createErrors.idCard}</div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Số điện thoại *</label>
              <input
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={createForm.phone}
                onChange={(e) => setCreateForm((f) => ({ ...f, phone: e.target.value }))}
                onBlur={() => setCreateTouched((t) => ({ ...t, phone: true }))}
                placeholder="0905123456"
                inputMode="tel"
              />
              {createTouched.phone && createErrors.phone ? (
                <div className="mt-1 text-xs text-red-600">{createErrors.phone}</div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Email *</label>
              <input
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={createForm.email}
                onChange={(e) => setCreateForm((f) => ({ ...f, email: e.target.value }))}
                onBlur={() => setCreateTouched((t) => ({ ...t, email: true }))}
                placeholder="vana@example.com"
                inputMode="email"
              />
              {createTouched.email && createErrors.email ? (
                <div className="mt-1 text-xs text-red-600">{createErrors.email}</div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Quan hệ *</label>
              <select
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={createForm.relationship}
                onChange={(e) => setCreateForm((f) => ({ ...f, relationship: e.target.value }))}
              >
                {RELATIONSHIPS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              {createTouched.relationship && createErrors.relationship ? (
                <div className="mt-1 text-xs text-red-600">{createErrors.relationship}</div>
              ) : null}
            </div>

            <div className="md:col-span-2 flex items-center justify-end gap-2">
              <button
                type="button"
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                onClick={() => {
                  setCreateForm({
                    apartmentId: '',
                    fullName: '',
                    dateOfBirth: '',
                    gender: 'Nam',
                    idCard: '',
                    phone: '',
                    email: '',
                    relationship: 'CHU_HO',
                  });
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
                {createStatus.submitting ? 'Đang tạo...' : 'Tạo cư dân'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="min-w-full text-sm">
          <thead className="text-left text-slate-500">
            <tr>
              <th className="px-4 py-3">Họ tên</th>
              <th className="px-4 py-3">Căn hộ</th>
              <th className="px-4 py-3">SĐT</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Quan hệ</th>
              {canWrite ? <th className="px-4 py-3 text-right">Thao tác</th> : null}
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="px-4 py-3 font-medium text-slate-900">{r.fullName}</td>
                <td className="px-4 py-3">{r.apartmentNumber || r.apartmentId}</td>
                <td className="px-4 py-3">{r.phone}</td>
                <td className="px-4 py-3">{r.email}</td>
                <td className="px-4 py-3">{r.relationship}</td>
                {canWrite ? (
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        onClick={() => {
                          setEditId(r.id);
                          setEditStatus({ submitting: false, error: '' });
                          setEditTouched({});
                          setEditForm(toResidentForm(r));
                        }}
                      >
                        Sửa
                      </button>
                      <button
                        className="rounded-md border border-red-300 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                        onClick={async () => {
                          if (!window.confirm(`Xóa cư dân: ${r.fullName}?`)) return;
                          try {
                            await deleteResident(r.id);
                            setResidents((prev) => prev.filter((x) => x.id !== r.id));
                          } catch (err) {
                            const status = err?.response?.status;
                            if (status === 401 || status === 403) alert('Không có quyền (cần ADMIN).');
                            else alert('Không xóa được. Kiểm tra backend/log.');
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
              <h2 className="text-lg font-semibold text-slate-900">Sửa cư dân</h2>
              <p className="mt-1 text-sm text-slate-500">PUT `/residents/{'{id}'}` (ADMIN). CCCD không sửa được.</p>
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
                apartmentId: true,
                fullName: true,
                dateOfBirth: true,
                gender: true,
                idCard: true,
                phone: true,
                email: true,
                relationship: true,
              });

              if (!canSubmitEdit) {
                setEditStatus({ submitting: false, error: 'Vui lòng kiểm tra lại các trường bị lỗi.' });
                return;
              }

              setEditStatus({ submitting: true, error: '' });
              try {
                // Note: backend ignores changing apartment/idCard, but DTO validation requires idCard non-null
                const payload = {
                  fullName: editForm.fullName.trim(),
                  dateOfBirth: editForm.dateOfBirth.trim(),
                  gender: editForm.gender,
                  idCard: String(editForm.idCard).trim(),
                  phone: String(editForm.phone).trim(),
                  email: editForm.email.trim(),
                  relationship: editForm.relationship,
                };

                const updated = await updateResident(editId, payload);
                setResidents((prev) => prev.map((x) => (x.id === editId ? updated : x)));
                setEditId(null);
              } catch (err) {
                const status = err?.response?.status;
                if (status === 401 || status === 403) setEditStatus({ submitting: false, error: 'Không có quyền (cần ADMIN).' });
                else setEditStatus({ submitting: false, error: 'Không cập nhật được. Kiểm tra backend/log.' });
              }
            }}
          >
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Apartment ID *</label>
              <input
                className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none"
                value={editForm.apartmentId}
                disabled
                readOnly
              />
              {editTouched.apartmentId && editErrors.apartmentId ? (
                <div className="mt-1 text-xs text-red-600">{editErrors.apartmentId}</div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Họ tên *</label>
              <input
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={editForm.fullName}
                onChange={(e) => setEditForm((f) => ({ ...f, fullName: e.target.value }))}
                onBlur={() => setEditTouched((t) => ({ ...t, fullName: true }))}
              />
              {editTouched.fullName && editErrors.fullName ? (
                <div className="mt-1 text-xs text-red-600">{editErrors.fullName}</div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Ngày sinh (YYYY-MM-DD) *</label>
              <input
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={editForm.dateOfBirth}
                onChange={(e) => setEditForm((f) => ({ ...f, dateOfBirth: e.target.value }))}
                onBlur={() => setEditTouched((t) => ({ ...t, dateOfBirth: true }))}
              />
              {editTouched.dateOfBirth && editErrors.dateOfBirth ? (
                <div className="mt-1 text-xs text-red-600">{editErrors.dateOfBirth}</div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Giới tính *</label>
              <select
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={editForm.gender}
                onChange={(e) => setEditForm((f) => ({ ...f, gender: e.target.value }))}
              >
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              {editTouched.gender && editErrors.gender ? (
                <div className="mt-1 text-xs text-red-600">{editErrors.gender}</div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">CCCD/CMND *</label>
              <input
                className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none"
                value={editForm.idCard}
                disabled
                readOnly
              />
              {editTouched.idCard && editErrors.idCard ? (
                <div className="mt-1 text-xs text-red-600">{editErrors.idCard}</div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Số điện thoại *</label>
              <input
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={editForm.phone}
                onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                onBlur={() => setEditTouched((t) => ({ ...t, phone: true }))}
              />
              {editTouched.phone && editErrors.phone ? (
                <div className="mt-1 text-xs text-red-600">{editErrors.phone}</div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Email *</label>
              <input
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={editForm.email}
                onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                onBlur={() => setEditTouched((t) => ({ ...t, email: true }))}
              />
              {editTouched.email && editErrors.email ? (
                <div className="mt-1 text-xs text-red-600">{editErrors.email}</div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Quan hệ *</label>
              <select
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={editForm.relationship}
                onChange={(e) => setEditForm((f) => ({ ...f, relationship: e.target.value }))}
              >
                {RELATIONSHIPS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              {editTouched.relationship && editErrors.relationship ? (
                <div className="mt-1 text-xs text-red-600">{editErrors.relationship}</div>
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
