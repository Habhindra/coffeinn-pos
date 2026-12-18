import React, { useState, useEffect } from 'react';
import { DollarSign, TrendingUp, ShoppingBag, Calculator, Plus, Trash2, ArrowLeft, Award, Coffee, Receipt, Calendar, Wallet } from 'lucide-react';

interface OwnerDashboardProps {
  onBackToPos: () => void;
  onOpenMenuManagement?: () => void;
  onOpenExpenses?: () => void;
}

interface Ingredient {
  id: string;
  name: string;
  costPerUnit: number;
  unit: string;
  amountUsed: number;
}

export const OwnerDashboard: React.FC<OwnerDashboardProps> = ({ onBackToPos, onOpenMenuManagement, onOpenExpenses }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // State Kalender (Mode Bulan: YYYY-MM atau Mode Tanggal: YYYY-MM-DD)
  const now = new Date();
  const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const [filterMode, setFilterMode] = useState<'MONTH' | 'DATE'>('MONTH');
  const [selectedMonthYear, setSelectedMonthYear] = useState<string>(currentMonthStr);
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  // State Kalkulator HPP Resep
  const [recipeName, setRecipeName] = useState('');
  const [sellingPrice, setSellingPrice] = useState<number>(0);
  const [ingredients, setIngredients] = useState<Ingredient[]>([
    { id: '1', name: '', costPerUnit: 0, unit: 'gr', amountUsed: 0 },
    { id: '2', name: '', costPerUnit: 0, unit: 'ml', amountUsed: 0 },
  ]);

  useEffect(() => {
    fetchDashboardData();
  }, [selectedMonthYear, selectedDate, filterMode]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      let url = '';
      if (filterMode === 'DATE') {
        url = `/.netlify/functions/owner-dashboard?date=${selectedDate}`;
      } else {
        const [yearStr, monthStr] = selectedMonthYear.split('-');
        url = `/.netlify/functions/owner-dashboard?month=${monthStr}&year=${yearStr}`;
      }
      const res = await fetch(url);
      if (res.ok) {
        const result = await res.json();
        setData(result);
      }
    } catch (err) {
      console.error('Gagal mengambil data dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  const addIngredient = () => {
    setIngredients([
      ...ingredients,
      { id: Date.now().toString(), name: '', costPerUnit: 0, unit: 'gr', amountUsed: 0 },
    ]);
  };

  const updateIngredient = (id: string, field: keyof Ingredient, value: any) => {
    setIngredients((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const removeIngredient = (id: string) => {
    setIngredients((prev) => prev.filter((item) => item.id !== id));
  };

  const calculatedTotalHPP = ingredients.reduce(
    (sum, ing) => sum + (Number(ing.costPerUnit) || 0) * (Number(ing.amountUsed) || 0),
    0
  );

  const estimatedProfit = sellingPrice - calculatedTotalHPP;
  const marginPercentage = sellingPrice > 0 ? ((estimatedProfit / sellingPrice) * 100).toFixed(1) : '0';

  return (
    <div className="min-h-screen bg-stone-100 text-stone-800 p-4 sm:p-8 font-sans pb-12">
      {/* Header & Filter Kalender Bulan */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 pb-4 border-b border-stone-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 tracking-wide">Owner Dashboard</h1>
          <p className="text-xs sm:text-sm text-stone-500">Rekapitulasi Penjualan, HPP & Pengeluaran</p>
        </div>

        {/* Filter Kalender Bulan/Tanggal & Tombol Navigasi */}
        <div className="flex flex-col md:flex-row w-full md:w-auto gap-2.5 items-stretch md:items-center">
          {/* Baris 1 Mobile: Toggle Mode + Picker */}
          <div className="flex gap-2 w-full md:w-auto">
            <div className="flex bg-white border border-stone-300 rounded-xl p-1 shadow-sm shrink-0">
              <button
                type="button"
                onClick={() => setFilterMode('MONTH')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  filterMode === 'MONTH' ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                Bulan
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('DATE')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  filterMode === 'DATE' ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                Tanggal
              </button>
            </div>

            <div className="flex-1 md:flex-initial flex items-center gap-2 bg-white border border-stone-300 rounded-xl px-3 py-2 shadow-sm">
              
              {filterMode === 'MONTH' ? (
                <input
                  type="month"
                  value={selectedMonthYear}
                  onChange={(e) => setSelectedMonthYear(e.target.value)}
                  className="w-full bg-transparent text-xs sm:text-sm font-bold text-stone-800 focus:outline-none cursor-pointer"
                />
              ) : (
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full bg-transparent text-xs sm:text-sm font-bold text-stone-800 focus:outline-none cursor-pointer"
                />
              )}
            </div>
          </div>

          {/* Baris 2 Mobile: Tombol Navigasi 3 Kolom Rapi */}
          <div className="grid grid-cols-3 sm:flex gap-2">
            {onOpenExpenses && (
              <button
                onClick={onOpenExpenses}
                className="flex items-center justify-center gap-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-2.5 sm:px-3.5 py-2.5 rounded-xl text-[11px] sm:text-sm font-bold transition active:scale-95 shadow-sm"
              >
                 <span className="truncate">Pengeluaran</span>
              </button>
            )}
            {onOpenMenuManagement && (
              <button
                onClick={onOpenMenuManagement}
                className="flex items-center justify-center gap-1.5 bg-stone-900 hover:bg-stone-800 text-white px-2.5 sm:px-3.5 py-2.5 rounded-xl text-[11px] sm:text-sm font-extrabold shadow-sm transition active:scale-95"
              >
                 <span className="truncate">Edit Menu</span>
              </button>
            )}
            <button
              onClick={onBackToPos}
              className="flex items-center justify-center gap-1.5 bg-white hover:bg-stone-50 text-stone-700 border border-stone-300 px-2.5 sm:px-3.5 py-2.5 rounded-xl text-[11px] sm:text-sm font-bold shadow-sm transition active:scale-95"
            >
               <span>Kembali</span>
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 text-stone-400 font-medium text-sm">Memuat laporan periode pilihan...</div>
      ) : (
        <>
          {/* Summary Financial Card Berdasarkan Bulan/Tanggal Dipilih */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-5 mb-6">
            {/* Total Omset Harian (Hari Ini) - Full width di mobile */}
            <div className="col-span-2 lg:col-span-1 bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 shadow-sm ">
              <div className="flex justify-between items-center text-stone-900 mb-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider">Omset Hari Ini</span>
                
              </div>
              <p className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
                Rp {(data?.summary?.todayOmset || 0).toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-stone-500 mt-1 font-medium">
                {data?.summary?.todayTransactionCount || 0} Transaksi Hari Ini
              </p>
            </div>

            {/* Total Omset Periode */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 shadow-sm">
              <div className="flex justify-between items-center text-stone-400 mb-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider">Total Omset</span>
                
              </div>
              <p className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
                Rp {(data?.summary?.totalOmset || 0).toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-stone-400 mt-1 font-medium">
                {data?.transactionCount || 0} Transaksi Terjadi
              </p>
            </div>

            {/* Total HPP Bahan Baku */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 shadow-sm">
              <div className="flex justify-between items-center text-stone-400 mb-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider">Total HPP Menu</span>
                
              </div>
              <p className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
                Rp {(data?.summary?.totalHpp || 0).toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-stone-400 mt-1 font-medium">
                Modal Bahan Baku Terjual
              </p>
            </div>

            {/* Total Pengeluaran Operasional */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 shadow-sm">
              <div className="flex justify-between items-center text-stone-400 mb-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider">Pengeluaran</span>
                
              </div>
              <p className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
                -Rp {(data?.summary?.totalPengeluaran || 0).toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-stone-400 mt-1 font-medium">
                Listrik, Gaji, dll
              </p>
            </div>

            {/* Laba Bersih Riil */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-300 shadow-sm ">
              <div className="flex justify-between items-center text-stone-900 mb-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider">Laba Bersih Riil</span>
                
              </div>
              <p className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
                Rp {(data?.summary?.labaBersihRiil || 0).toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-stone-900 mt-1 font-bold">
                Omset - HPP - Pengeluaran
              </p>
            </div>
          </div>

          {/* Section: Best Seller & Kalkulator HPP */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Menu Terlaris (Best Seller Periode Ini) */}
            <div className="bg-white p-4 sm:p-6 rounded-2xl border border-stone-200 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                
                <h2 className="text-base sm:text-lg font-bold text-stone-900">Menu Terlaris</h2>
              </div>

              {!data?.bestSellers || data?.bestSellers?.length === 0 ? (
                <p className="text-stone-400 text-xs sm:text-sm text-center py-8">Belum ada data penjualan pada bulan ini</p>
              ) : (
                <div className="space-y-3">
                  {data?.bestSellers?.map((item: any, idx: number) => {
                    const maxQty = data.bestSellers[0].qty || 1;
                    const percentage = Math.round((item.qty / maxQty) * 100);
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-stone-800">{idx + 1}. {item.name}</span>
                          <span className="text-stone-900">{item.qty} Porsi (Rp {item.totalSales.toLocaleString('id-ID')})</span>
                        </div>
                        <div className="w-full bg-stone-100 h-2.5 rounded-full overflow-hidden">
                          <div
                            className="bg-stone-900 h-full rounded-full transition-all duration-500"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Simulator / Kalkulator HPP Resep Kopi */}
            <div className="bg-white p-4 sm:p-6 rounded-2xl border border-stone-200 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                
                <h2 className="text-base sm:text-lg font-bold text-stone-900">Kalkulator HPP Resep Kopi</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">Nama Menu</label>
                  <input
                    type="text"
                    placeholder="Contoh: Dirty Latte"
                    value={recipeName}
                    onChange={(e) => setRecipeName(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs font-semibold text-stone-800 focus:outline-none focus:border-stone-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">Harga Jual (Rp)</label>
                  <input
                    type="number"
                    placeholder="22000"
                    value={sellingPrice || ''}
                    onChange={(e) => setSellingPrice(Number(e.target.value))}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs font-bold text-stone-800 focus:outline-none focus:border-stone-900"
                  />
                </div>
              </div>

              {/* List Bahan Baku */}
              <div className="space-y-2 mb-4">
                <label className="block text-[11px] font-bold text-stone-600">Komposisi Bahan Baku</label>
                {ingredients.map((ing, idx) => (
                  <div key={ing.id} className="bg-stone-50 p-2.5 rounded-xl border border-stone-200 flex flex-col sm:flex-row gap-2 sm:items-center">
                    <input
                      type="text"
                      placeholder={idx === 0 ? 'Contoh: Biji Kopi (Espresso Blend)' : idx === 1 ? 'Contoh: Fresh Milk' : 'Nama Bahan'}
                      value={ing.name}
                      onChange={(e) => updateIngredient(ing.id, 'name', e.target.value)}
                      className="w-full sm:flex-1 bg-white border border-stone-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-stone-800"
                    />
                    <div className="flex gap-2 items-center justify-between sm:justify-start">
                      <div className="flex flex-col">
                        <span className="text-[9px] font-bold text-stone-400">Takaran</span>
                        <div className="flex gap-1 items-center">
                          <input
                            type="number"
                            min="0"
                            placeholder="18"
                            value={ing.amountUsed || ''}
                            onChange={(e) => updateIngredient(ing.id, 'amountUsed', Math.max(0, Number(e.target.value)))}
                            className="w-14 bg-white border border-stone-200 rounded-lg px-2 py-1 text-xs font-bold text-stone-800"
                          />
                          <span className="text-[10px] font-bold text-stone-400">gr/ml</span>
                        </div>
                      </div>

                      <div className="flex flex-col">
                        <span className="text-[9px] font-bold text-stone-400">Modal (Rp/gr/ml)</span>
                        <div className="flex gap-1 items-center">
                          <input
                            type="number"
                            min="0"
                            placeholder="200"
                            value={ing.costPerUnit || ''}
                            onChange={(e) => updateIngredient(ing.id, 'costPerUnit', Math.max(0, Number(e.target.value)))}
                            className="w-18 bg-white border border-stone-200 rounded-lg px-2 py-1 text-xs font-bold text-stone-800"
                          />
                          <button
                            onClick={() => removeIngredient(ing.id)}
                            className="text-stone-900 hover:text-stone-900 p-1"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                <button
                  onClick={addIngredient}
                  className="w-full py-2 bg-stone-100 hover:bg-slate-200 text-stone-600 text-xs font-bold rounded-xl flex items-center justify-center gap-1 transition"
                >
                  <Plus size={14} /> Tambah Bahan Baku
                </button>
              </div>

              {/* Ringkasan Profitability Resep */}
              <div className="bg-stone-100 border border-stone-200 rounded-xl p-3.5 text-xs space-y-1">
                <div className="flex justify-between font-semibold text-stone-700">
                  <span>Total HPP Resep:</span>
                  <span className="font-bold text-stone-900">Rp {calculatedTotalHPP.toLocaleString('id-ID')}</span>
                </div>
                {sellingPrice > 0 && (
                  <>
                    <div className="flex justify-between font-semibold text-stone-700">
                      <span>Profit Bersih / Porsi:</span>
                      <span className="font-bold text-stone-900">Rp {estimatedProfit.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between font-bold text-stone-900 pt-1 border-t border-stone-200">
                      <span>Margin Keuntungan:</span>
                      <span>{marginPercentage}%</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Section: Riwayat Transaksi */}
          <div className="mt-6 bg-white p-4 sm:p-6 rounded-2xl border border-stone-200 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                
                <h2 className="text-base sm:text-lg font-bold text-stone-900">
                  Riwayat Transaksi ({data?.transactions?.length || 0})
                </h2>
              </div>
              <span className="text-xs font-semibold text-stone-500">
                {filterMode === 'DATE' ? `Tanggal: ${selectedDate}` : `Bulan: ${selectedMonthYear}`}
              </span>
            </div>

            {!data?.transactions || data.transactions.length === 0 ? (
              <p className="text-stone-400 text-xs sm:text-sm text-center py-8">
                Belum ada transaksi pada periode ini
              </p>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto pr-1">
                {data.transactions.map((trx: any) => (
                  <div key={trx.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-sm text-stone-900">{trx.customerName}</span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          trx.paymentMethod === 'QRIS'
                            ? 'bg-stone-100 text-stone-900 border border-stone-300'
                            : 'bg-stone-100 text-stone-900 border border-stone-300'
                        }`}>
                          {trx.paymentMethod}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-stone-100 text-stone-600 border border-stone-200">
                          {trx.orderType === 'TAKE_AWAY' ? 'Take Away' : 'Dine In'}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-0.5">
                        {trx.items?.map((i: any) => `${i.name} x${i.quantity}${i.notes ? ` (${i.notes})` : ''}`).join(', ')}
                      </p>
                      <p className="text-[11px] text-stone-400 font-mono mt-0.5">
                        {new Date(trx.createdAt).toLocaleString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                    <div className="sm:text-right">
                      <div className="font-bold tracking-tight text-stone-900 text-sm sm:text-base tabular-nums">
                        Rp {Number(trx.totalAmount).toLocaleString('id-ID')}
                      </div>
                      {trx.cashAmount != null && (
                        <div className="text-[11px] text-stone-500 tabular-nums">
                          Bayar: Rp {Number(trx.cashAmount).toLocaleString('id-ID')}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};