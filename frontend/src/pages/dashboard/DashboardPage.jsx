import React, { useEffect, useMemo, useState } from 'react';
import { fetchApartments } from '../../api/apartmentsApi.js';
import { fetchResidents } from '../../api/residentsApi.js';
import { fetchFees } from '../../api/feesApi.js';

function StatCard({ label, value }) {
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="text-sm text-slate-500">{label}</div>
      <div className="mt-1 text-3xl font-bold text-slate-900">{value}</div>
    </div>
  );
}

export default function DashboardPage() {
  const [apartments, setApartments] = useState([]);
  const [residents, setResidents] = useState([]);
  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [warnings, setWarnings] = useState([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      setWarnings([]);
      try {
        const results = await Promise.allSettled([fetchApartments(), fetchResidents(), fetchFees()]);
        const [aRes, rRes, fRes] = results;

        if (cancelled) return;

        if (aRes.status === 'fulfilled') setApartments(aRes.value);
        else throw aRes.reason;

        if (rRes.status === 'fulfilled') setResidents(rRes.value);
        else {
          const status = rRes.reason?.response?.status;
          if (status === 403) setWarnings((w) => [...w, 'Bạn không có quyền xem danh sách cư dân (cần ADMIN/MANAGER).']);
          else setWarnings((w) => [...w, 'Không tải được dữ liệu cư dân.']);
          setResidents([]);
        }

        if (fRes.status === 'fulfilled') setFees(fRes.value);
        else {
          setWarnings((w) => [...w, 'Không tải được dữ liệu khoản phí.']);
          setFees([]);
        }
      } catch (e) {
        if (cancelled) return;
        const status = e?.response?.status;
        if (status === 401) setError('401 Unauthorized: hãy đăng xuất và đăng nhập lại.');
        else setError('Không tải được dữ liệu Dashboard. Kiểm tra backend và đăng nhập.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const unpaidFees = useMemo(() => fees.filter((x) => x && x.paid === false), [fees]);

  if (loading) return <div className="text-slate-600">Đang tải Dashboard...</div>;
  if (error) return <div className="rounded-md bg-red-50 p-4 text-sm text-red-700">{error}</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Tổng quan</h1>
        <p className="mt-1 text-sm text-slate-500">Dữ liệu lấy từ backend.</p>
      </div>

      {warnings.length ? (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <ul className="list-disc space-y-1 pl-5">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatCard label="Căn hộ" value={apartments.length} />
        <StatCard label="Cư dân" value={residents.length} />
        <StatCard label="Khoản phí" value={fees.length} />
      </div>

      <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Phí chưa thanh toán</h2>
          <div className="text-sm text-slate-500">{unpaidFees.length} mục</div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr>
                <th className="px-3 py-2">Căn hộ</th>
                <th className="px-3 py-2">Tên phí</th>
                <th className="px-3 py-2 text-right">Số tiền</th>
                <th className="px-3 py-2">Hạn</th>
              </tr>
            </thead>
            <tbody>
              {unpaidFees.map((fee) => (
                <tr key={fee.id} className="border-t border-slate-100">
                  <td className="px-3 py-2">{fee.apartmentId}</td>
                  <td className="px-3 py-2">{fee.name}</td>
                  <td className="px-3 py-2 text-right">{Number(fee.amount).toLocaleString('vi-VN')}</td>
                  <td className="px-3 py-2">{fee.dueDate}</td>
                </tr>
              ))}
              {!unpaidFees.length ? (
                <tr>
                  <td className="px-3 py-3 text-slate-500" colSpan={4}>
                    Không có dữ liệu.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
