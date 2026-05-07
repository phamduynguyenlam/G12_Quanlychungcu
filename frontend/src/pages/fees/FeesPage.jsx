import React, { useEffect, useMemo, useState } from 'react';
import { fetchApartments } from '../../api/apartmentsApi.js';
import {
  createFeeForAllApartments,
  createFeeForApartment,
  fetchFeesByApartment,
  updateFeePaidStatus,
} from '../../api/feesApi.js';
import { useAuth } from '../../hooks/useAuth.js';
import { isNonEmptyString, isValidISODate } from '../../utils/validators.js';

const FEE_TYPES = ['DIEN', 'NUOC', 'QUAN_LY', 'GUI_XE', 'KHAC'];

function validateFee(form) {
  const errors = {};
  if (!isNonEmptyString(form.name)) errors.name = 'Tên khoản phí là bắt buộc.';

  const amountNum = Number(form.amount);
  if (!Number.isFinite(amountNum) || amountNum <= 0) errors.amount = 'Số tiền phải là số > 0.';

  if (form.dueDate && !isValidISODate(form.dueDate)) errors.dueDate = 'Hạn nộp phải là YYYY-MM-DD.';

  return errors;
}

function formatMoney(value) {
  if (value == null) return '';
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value);
  return n.toLocaleString('vi-VN');
}

export default function FeesPage() {
  const { auth } = useAuth();
  const canCreate = auth?.role === 'ADMIN';
  const canMarkPaid = auth?.role === 'ADMIN' || auth?.role === 'MANAGER';

  const [apartments, setApartments] = useState([]);
  const [selectedApartmentId, setSelectedApartmentId] = useState('');

  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [createMode, setCreateMode] = useState('apartment'); // apartment | all
  const [createTouched, setCreateTouched] = useState({});
  const [createStatus, setCreateStatus] = useState({ submitting: false, error: '', success: '' });
  const [createForm, setCreateForm] = useState({
    name: '',
    description: '',
    amount: '',
    type: 'QUAN_LY',
    dueDate: '',
  });

  useEffect(() => {
    let cancelled = false;
    async function init() {
      setLoading(true);
      setError('');
      try {
        const a = await fetchApartments();
        if (cancelled) return;
        setApartments(a);
        if (a.length) setSelectedApartmentId(String(a[0].id));
      } catch (e) {
        if (cancelled) return;
        const status = e?.response?.status;
        if (status === 401) setError('401 Unauthorized: hãy đăng xuất và đăng nhập lại.');
        else if (status === 403) setError('403 Forbidden: không đủ quyền xem căn hộ (ADMIN/MANAGER).');
        else setError('Không tải được danh sách căn hộ.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadFees() {
      if (!selectedApartmentId) return;
      setLoading(true);
      setError('');
      try {
        const data = await fetchFeesByApartment(Number(selectedApartmentId));
        if (!cancelled) setFees(data);
      } catch (e) {
        if (cancelled) return;
        const status = e?.response?.status;
        if (status === 401) setError('401 Unauthorized: hãy đăng xuất và đăng nhập lại.');
        else if (status === 403) setError('403 Forbidden: không đủ quyền xem phí (ADMIN/MANAGER).');
        else setError('Không tải được khoản phí. Kiểm tra backend.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadFees();
    return () => {
      cancelled = true;
    };
  }, [selectedApartmentId]);

  const createErrors = useMemo(() => validateFee(createForm), [createForm]);
  const canSubmitCreate = useMemo(() => Object.keys(createErrors).length === 0, [createErrors]);

  if (loading && !apartments.length) return <div className="text-slate-600">Đang tải khoản phí...</div>;
  if (error) return <div className="rounded-md bg-red-50 p-4 text-sm text-red-700">{error}</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Khoản phí</h1>
          <p className="mt-1 text-sm text-slate-500">Backend: `/fees/apartment/{'{apartmentId}'}`.</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            className="w-72 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
            value={selectedApartmentId}
            onChange={(e) => setSelectedApartmentId(e.target.value)}
          >
            {apartments.map((a) => (
              <option key={a.id} value={a.id}>
                {a.apartmentNumber} ({a.status}) - {a.building || '-'} / {a.floor || '-'}
              </option>
            ))}
          </select>
          {canCreate ? (
            <button
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              onClick={() => {
                setCreateStatus({ submitting: false, error: '', success: '' });
                setCreateOpen((v) => !v);
              }}
            >
              + Tạo phí
            </button>
          ) : null}
        </div>
      </div>

      {createOpen && canCreate ? (
        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Tạo khoản phí</h2>
              <p className="mt-1 text-sm text-slate-500">
                {createMode === 'apartment'
                  ? 'POST /fees/apartment/{apartmentId}'
                  : 'POST /fees/all-apartments (OCCUPIED)'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Gợi ý: với type <span className="font-mono">QUAN_LY</span>, backend sẽ tự tính theo diện tích nếu bạn nhập
                amount là <span className="font-mono">đơn giá / m²</span>.
              </p>
            </div>
            <button
              className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
              onClick={() => setCreateOpen(false)}
            >
              Đóng
            </button>
          </div>

          <div className="mb-4 flex items-center gap-2">
            <button
              type="button"
              className={`rounded-md px-3 py-2 text-sm font-medium ${
                createMode === 'apartment'
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
              onClick={() => setCreateMode('apartment')}
            >
              Theo căn hộ
            </button>
            <button
              type="button"
              className={`rounded-md px-3 py-2 text-sm font-medium ${
                createMode === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
              onClick={() => setCreateMode('all')}
            >
              Tất cả căn OCCUPIED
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
              setCreateTouched({ name: true, amount: true, dueDate: true });

              if (!canSubmitCreate) {
                setCreateStatus({ submitting: false, error: 'Vui lòng kiểm tra lại các trường bị lỗi.', success: '' });
                return;
              }

              setCreateStatus({ submitting: true, error: '', success: '' });
              try {
                const payload = {
                  name: createForm.name.trim(),
                  description: createForm.description.trim() || null,
                  amount: Number(createForm.amount),
                  type: createForm.type || null,
                  dueDate: createForm.dueDate ? createForm.dueDate.trim() : null,
                };

                if (createMode === 'apartment') {
                  const created = await createFeeForApartment(Number(selectedApartmentId), payload);
                  setFees((prev) => [created, ...prev]);
                  setCreateStatus({ submitting: false, error: '', success: 'Tạo phí thành công.' });
                } else {
                  await createFeeForAllApartments(payload);
                  // reload current apartment fees
                  const data = await fetchFeesByApartment(Number(selectedApartmentId));
                  setFees(data);
                  setCreateStatus({ submitting: false, error: '', success: 'Tạo phí hàng loạt thành công.' });
                }

                setCreateForm({ name: '', description: '', amount: '', type: 'QUAN_LY', dueDate: '' });
                setCreateTouched({});
              } catch (err) {
                const status = err?.response?.status;
                if (status === 401 || status === 403) {
                  setCreateStatus({ submitting: false, error: 'Không có quyền (cần ADMIN).', success: '' });
                } else {
                  setCreateStatus({ submitting: false, error: 'Không tạo được phí. Kiểm tra backend/log.', success: '' });
                }
              }
            }}
          >
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Tên phí *</label>
              <input
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={createForm.name}
                onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))}
                onBlur={() => setCreateTouched((t) => ({ ...t, name: true }))}
                placeholder="Phí quản lý tháng 06/2026"
              />
              {createTouched.name && createErrors.name ? (
                <div className="mt-1 text-xs text-red-600">{createErrors.name}</div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Type</label>
              <select
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={createForm.type}
                onChange={(e) => setCreateForm((f) => ({ ...f, type: e.target.value }))}
              >
                {FEE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-medium text-slate-700">Mô tả</label>
              <input
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={createForm.description}
                onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="(tuỳ chọn)"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Amount *</label>
              <input
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={createForm.amount}
                onChange={(e) => setCreateForm((f) => ({ ...f, amount: e.target.value }))}
                onBlur={() => setCreateTouched((t) => ({ ...t, amount: true }))}
                placeholder={createForm.type === 'QUAN_LY' ? 'Đơn giá / m² (vd: 7000)' : 'Số tiền (vd: 500000)'}
                inputMode="decimal"
              />
              {createTouched.amount && createErrors.amount ? (
                <div className="mt-1 text-xs text-red-600">{createErrors.amount}</div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Hạn nộp</label>
              <input
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                value={createForm.dueDate}
                onChange={(e) => setCreateForm((f) => ({ ...f, dueDate: e.target.value }))}
                onBlur={() => setCreateTouched((t) => ({ ...t, dueDate: true }))}
                placeholder="2026-06-15"
              />
              {createTouched.dueDate && createErrors.dueDate ? (
                <div className="mt-1 text-xs text-red-600">{createErrors.dueDate}</div>
              ) : null}
            </div>

            <div className="md:col-span-2 flex items-center justify-end gap-2">
              <button
                type="button"
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                onClick={() => {
                  setCreateForm({ name: '', description: '', amount: '', type: 'QUAN_LY', dueDate: '' });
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
                {createStatus.submitting ? 'Đang tạo...' : 'Tạo'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="min-w-full text-sm">
          <thead className="text-left text-slate-500">
            <tr>
              <th className="px-4 py-3">Tên phí</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3 text-right">Số tiền</th>
              <th className="px-4 py-3">Hạn</th>
              <th className="px-4 py-3">Trạng thái</th>
              {canMarkPaid ? <th className="px-4 py-3 text-right">Thao tác</th> : null}
            </tr>
          </thead>
          <tbody>
            {fees.map((f) => (
              <tr key={f.id} className="border-t border-slate-100">
                <td className="px-4 py-3 font-medium text-slate-900">{f.name}</td>
                <td className="px-4 py-3">{f.type || '-'}</td>
                <td className="px-4 py-3 text-right">{formatMoney(f.amount)}</td>
                <td className="px-4 py-3">{f.dueDate || '-'}</td>
                <td className="px-4 py-3">
                  {f.paid ? (
                    <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
                      Đã thanh toán
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700 ring-1 ring-amber-200">
                      Chưa thanh toán
                    </span>
                  )}
                </td>
                {canMarkPaid ? (
                  <td className="px-4 py-3 text-right">
                    <button
                      className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      onClick={async () => {
                        try {
                          const nextPaid = !Boolean(f.paid);
                          const updated = await updateFeePaidStatus(f.id, nextPaid);
                          setFees((prev) => prev.map((x) => (x.id === f.id ? updated : x)));
                        } catch (e) {
                          const status = e?.response?.status;
                          if (status === 401 || status === 403) alert('Không có quyền cập nhật trạng thái.');
                          else alert('Không cập nhật được trạng thái. Kiểm tra backend/log.');
                        }
                      }}
                    >
                      {f.paid ? 'Đánh dấu CHƯA trả' : 'Đánh dấu ĐÃ trả'}
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
            {!fees.length ? (
              <tr>
                <td className="px-4 py-4 text-slate-500" colSpan={canMarkPaid ? 6 : 5}>
                  Không có dữ liệu.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

