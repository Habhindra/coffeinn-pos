import React, { useState, useEffect } from 'react';
import { ShoppingBag, Plus, Minus, CreditCard, Banknote, CheckCircle, LogOut, X, Search, Utensils, ShoppingBag as TakeAwayIcon, User, LayoutDashboard, Receipt, Calendar } from 'lucide-react';

interface Menu {
  id: string;
  name: string;
  price: number;
  hpp: number;
  categoryId: string;
  imageUrl?: string;
}

interface Category {
  id: string;
  name: string;
  menus: Menu[];
}

interface CartItem extends Menu {
  quantity: number;
  notes?: string;
}

interface PosLayoutProps {
  currentUser: { id: string; name: string; role: string };
  onLogout?: () => void;
  onOpenDashboard?: () => void;
}

export const PosLayout: React.FC<PosLayoutProps> = ({ currentUser, onLogout, onOpenDashboard }) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cart, setCart] = useState<CartItem[]>([]);
  
  const [orderType, setOrderType] = useState<'DINE_IN' | 'TAKE_AWAY'>('DINE_IN');
  const [customerName, setCustomerName] = useState<string>('');
  
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'QRIS'>('CASH');
  const [cashPaid, setCashPaid] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastTransaction, setLastTransaction] = useState<any>(null);
  
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);
  const [pendingBills, setPendingBills] = useState<any[]>([]);
  const [isPendingModalOpen, setIsPendingModalOpen] = useState(false);
  const [editingPendingId, setEditingPendingId] = useState<string | null>(null);
  const [pendingSavedInfo, setPendingSavedInfo] = useState<{ customerName: string; totalAmount: number } | null>(null);

  // State Modal Riwayat & Omset Harian (untuk Kasir & Owner)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [historyData, setHistoryData] = useState<any>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const now = new Date();
  const [historyFilterMode, setHistoryFilterMode] = useState<'DATE' | 'MONTH'>('DATE');
  const [historyDate, setHistoryDate] = useState<string>(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  );
  const [historyMonthYear, setHistoryMonthYear] = useState<string>(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  );

  useEffect(() => {
    if (isHistoryOpen) {
      fetchHistoryData();
    }
  }, [isHistoryOpen, historyFilterMode, historyDate, historyMonthYear]);

  const fetchHistoryData = async () => {
    setHistoryLoading(true);
    try {
      let url = '';
      if (historyFilterMode === 'DATE') {
        url = `/.netlify/functions/owner-dashboard?date=${historyDate}`;
      } else {
        const [yearStr, monthStr] = historyMonthYear.split('-');
        url = `/.netlify/functions/owner-dashboard?month=${monthStr}&year=${yearStr}`;
      }
      const res = await fetch(url);
      if (res.ok) {
        const result = await res.json();
        setHistoryData(result);
      }
    } catch (err) {
      console.error('Gagal mengambil riwayat transaksi:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchMenuData();
    fetchPendingBills();
  }, []);

  const fetchPendingBills = async () => {
    try {
      const res = await fetch('/.netlify/functions/transactions?status=PENDING');
      if (res.ok) {
        const data = await res.json();
        setPendingBills(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Gagal mengambil bill pending:', err);
    }
  };

  const fetchMenuData = async () => {
    try {
      const res = await fetch('/.netlify/functions/menu-management');
      const data = await res.json();
      if (res.ok) {
        if (data.categories && data.menus) {
          const categoriesWithMenus = data.categories.map((cat: any) => ({
            ...cat,
            menus: data.menus.filter((m: any) => m.categoryId === cat.id),
          }));
          setCategories(categoriesWithMenus);
        } else if (Array.isArray(data)) {
          setCategories(data);
        }
      }
    } catch (err) {
      console.error('Gagal mengambil data menu:', err);
    }
  };

  const formatNumberWithDots = (val: string | number) => {
    const numStr = val.toString().replace(/\D/g, '');
    if (!numStr) return '';
    return parseInt(numStr, 10).toLocaleString('id-ID');
  };

  const handleCashInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/\D/g, '');
    setCashPaid(rawValue);
  };

  const addToCart = (menu: Menu) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === menu.id);
      if (existing) {
        return prev.map((item) =>
          item.id === menu.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...menu, quantity: 1 }];
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const updateItemNote = (id: string, notes: string) => {
    setCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, notes } : item))
    );
  };

  const loadPendingBillToCart = (bill: any) => {
    setEditingPendingId(bill.id);
    setCustomerName(bill.customerName === '-' ? '' : bill.customerName || '');
    setOrderType(bill.orderType === 'TAKE_AWAY' ? 'TAKE_AWAY' : 'DINE_IN');
    setCart(
      (bill.items || []).map((i: any) => ({
        id: i.menuId,
        name: i.menu?.name || 'Menu',
        price: Number(i.priceAtSale || i.menu?.price || 0),
        hpp: Number(i.hppAtSale || i.menu?.hpp || 0),
        categoryId: i.menu?.categoryId || '',
        quantity: i.quantity,
        notes: i.notes || '',
      }))
    );
    setIsPendingModalOpen(false);
  };

  const totalAmount = cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
  const totalItemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const numericCashPaid = parseFloat(cashPaid) || 0;
  const change = numericCashPaid - totalAmount;

  const handleCheckout = async (targetStatus: 'COMPLETED' | 'PENDING' = 'COMPLETED') => {
    if (cart.length === 0) return;
    if (targetStatus === 'COMPLETED' && paymentMethod === 'CASH' && numericCashPaid < totalAmount) {
      alert('Uang pembayaran kurang!');
      return;
    }

    setIsProcessing(true);
    try {
      const method = editingPendingId ? 'PUT' : 'POST';
      const res = await fetch('/.netlify/functions/transactions', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingPendingId,
          userId: currentUser.id,
          customerName: customerName.trim() || 'Pelanggan',
          orderType,
          status: targetStatus,
          items: cart.map(item => ({
            menuId: item.id,
            quantity: item.quantity,
            price: item.price,
            hpp: item.hpp || 0,
            notes: item.notes || '',
          })),
          paymentMethod,
          totalAmount,
          cashPaid: targetStatus === 'COMPLETED' ? (paymentMethod === 'CASH' ? numericCashPaid : totalAmount) : null,
          changeAmount: targetStatus === 'COMPLETED' ? (paymentMethod === 'CASH' ? change : 0) : null,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        if (targetStatus === 'COMPLETED') {
          setLastTransaction(data.transaction);
        } else {
          setPendingSavedInfo({
            customerName: customerName.trim() || 'Pelanggan',
            totalAmount,
          });
        }
        setCart([]);
        setCashPaid('');
        setCustomerName('');
        setEditingPendingId(null);
        setIsMobileCartOpen(false);
        fetchPendingBills();
      } else {
        alert(data.message || 'Transaksi gagal');
      }
    } catch (err) {
      alert('Terjadi kesalahan sistem saat memproses transaksi');
    } finally {
      setIsProcessing(false);
    }
  };

  const allMenus = categories.flatMap((cat) => cat.menus || []);
  const filteredMenus = allMenus.filter((menu) => {
    const matchesCategory = selectedCategory === 'all' || menu.categoryId === selectedCategory;
    const matchesSearch = menu.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="relative flex flex-col lg:flex-row h-screen bg-stone-100 text-stone-800 overflow-hidden font-sans">
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 pb-28 lg:pb-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-4 pb-3 border-b border-stone-200">
          <div className="flex items-center justify-between w-full sm:w-auto">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-stone-900 text-white flex items-center justify-center font-bold text-sm">
                C
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-bold text-stone-900 leading-tight">Coffeinn POS</h1>
                <p className="text-xs text-stone-500">
                  {currentUser.name} · <span className="uppercase">{currentUser.role}</span>
                </p>
              </div>
            </div>

            {onLogout && (
              <button
                onClick={onLogout}
                className="sm:hidden bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95"
              >
                Log Out
              </button>
            )}
          </div>
          
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
            <div className="grid grid-cols-2 sm:flex gap-2">
              <button
                onClick={() => {
                  fetchPendingBills();
                  setIsPendingModalOpen(true);
                }}
                className="flex items-center justify-center bg-stone-100 hover:bg-stone-100 text-stone-900 border border-stone-300 px-3 py-2 rounded-xl text-xs font-bold transition active:scale-95"
              >
                Bill Pending ({pendingBills.length})
              </button>

              <button
                onClick={() => setIsHistoryOpen(true)}
                className="flex items-center justify-center bg-white hover:bg-stone-50 text-stone-700 border border-stone-300 px-3.5 py-2 rounded-xl text-xs font-bold transition active:scale-95 shadow-sm"
              >
                Omset & Riwayat
              </button>
            </div>

            {currentUser.role === 'OWNER' && onOpenDashboard && (
              <button
                onClick={onOpenDashboard}
                className="w-full sm:w-auto flex items-center justify-center bg-stone-900 hover:bg-stone-800 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition active:scale-95 shadow-sm"
              >
                Dashboard Owner
              </button>
            )}
            
            {onLogout && (
              <button
                onClick={onLogout}
                className="hidden sm:flex items-center bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-3.5 py-2 rounded-xl text-xs font-bold transition active:scale-95"
              >
                Log Out
              </button>
            )}
          </div>
        </div>

        <div className="mb-4">
          <div className="relative w-full">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              placeholder="Cari menu kopi atau minuman..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-stone-200 focus:border-stone-900 rounded-xl pl-10 pr-10 py-2.5 text-sm text-stone-800 placeholder-slate-400 focus:outline-none shadow-sm transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 mb-6">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition whitespace-nowrap ${
              selectedCategory === 'all'
                ? 'bg-stone-900 text-white shadow-sm'
                : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
            }`}
          >
            Semua
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition whitespace-nowrap ${
                selectedCategory === cat.id
                  ? 'bg-stone-900 text-white shadow-sm'
                  : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {filteredMenus.length === 0 ? (
          <div className="text-center py-16 text-stone-500 bg-white border border-stone-200 rounded-2xl shadow-sm">
            <p className="text-base font-semibold">Menu "{searchQuery}" tidak ditemukan</p>
            <p className="text-xs text-stone-400 mt-1">Coba gunakan kata kunci pencarian yang lain</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3">
            {filteredMenus.map((menu) => {
              const inCart = cart.find((c) => c.id === menu.id);
              return (
                <button
                  type="button"
                  key={menu.id}
                  onClick={() => addToCart(menu)}
                  className={`text-left bg-white border rounded-xl p-3.5 flex flex-col justify-between min-h-[96px] transition active:scale-[0.98] ${
                    inCart
                      ? 'border-stone-900 ring-1 ring-stone-900'
                      : 'border-stone-200 hover:border-stone-400'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2 w-full">
                    <h3 className="font-semibold text-sm text-stone-900 leading-snug line-clamp-2">
                      {menu.name}
                    </h3>
                    {inCart && (
                      <span className="shrink-0 bg-stone-900 text-white text-[11px] font-bold px-1.5 py-0.5 rounded-md tabular-nums">
                        {inCart.quantity}
                      </span>
                    )}
                  </div>
                  <p className="text-stone-600 font-semibold text-xs mt-3 tabular-nums">
                    Rp {Number(menu.price).toLocaleString('id-ID')}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* PANEL KERANJANG DESKTOP */}
      <div className="hidden lg:flex lg:w-96 bg-white border-l border-stone-200 p-6 flex-col justify-between shadow-lg">
        <div className="flex flex-col justify-between h-full">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-stone-900">
                
                <h2 className="text-xl font-bold text-stone-900">Keranjang Pesanan</h2>
              </div>
            </div>

            <div className="space-y-3 mb-4 p-3 bg-stone-50 border border-stone-200 rounded-xl">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setOrderType('DINE_IN')}
                  className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    orderType === 'DINE_IN'
                      ? 'bg-stone-900 text-white shadow-sm'
                      : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-100'
                  }`}
                >
                   Dine In
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType('TAKE_AWAY')}
                  className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    orderType === 'TAKE_AWAY'
                      ? 'bg-stone-900 text-white shadow-sm'
                      : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-100'
                  }`}
                >
                   Take Away
                </button>
              </div>

              <div className="relative">
                
                <input
                  type="text"
                  placeholder="Nama Pelanggan (Opsional)"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full bg-white border border-stone-200 rounded-lg pl-9 pr-3 py-2 text-xs text-stone-800 placeholder-slate-400 focus:outline-none focus:border-stone-900 shadow-sm"
                />
              </div>
            </div>

            <div className="space-y-2.5 max-h-[32vh] overflow-y-auto pr-1">
              {cart.length === 0 ? (
                <p className="text-stone-400 text-center py-6 text-sm font-medium">
                  Keranjang masih kosong
                </p>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.id}
                    className="bg-stone-50 rounded-xl p-3 border border-stone-200 shadow-sm space-y-2"
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="font-bold text-sm text-stone-800">{item.name}</h4>
                        <p className="text-xs font-bold text-stone-900 mt-0.5 tabular-nums">
                          Rp {(Number(item.price) * item.quantity).toLocaleString('id-ID')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(item.id, -1)}
                          className="w-7 h-7 rounded-lg bg-slate-200 flex items-center justify-center text-stone-700 hover:bg-slate-300 active:scale-95 transition"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="text-sm font-bold w-5 text-center text-stone-800">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.id, 1)}
                          className="w-7 h-7 rounded-lg bg-slate-200 flex items-center justify-center text-stone-700 hover:bg-slate-300 active:scale-95 transition"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      placeholder="Catatan (misal: Less Ice, No Sugar)"
                      value={item.notes || ''}
                      onChange={(e) => updateItemNote(item.id, e.target.value)}
                      className="w-full bg-white border border-stone-200 rounded-lg px-2.5 py-1.5 text-[11px] text-stone-700 placeholder-stone-400 focus:outline-none focus:border-stone-900"
                    />
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-stone-200">
            <div className="flex justify-between items-center mb-4">
              <span className="text-stone-600 font-bold">Total Tagihan</span>
              <span className="text-2xl font-bold tracking-tight text-stone-900">
                Rp {totalAmount.toLocaleString('id-ID')}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-4">
              <button
                onClick={() => setPaymentMethod('CASH')}
                className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition ${
                  paymentMethod === 'CASH'
                    ? 'bg-stone-100 border-stone-900 text-stone-900 shadow-sm'
                    : 'border-stone-200 bg-stone-50 text-stone-500 hover:bg-stone-100'
                }`}
              >
                 CASH
              </button>
              <button
                onClick={() => setPaymentMethod('QRIS')}
                className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition ${
                  paymentMethod === 'QRIS'
                    ? 'bg-stone-100 border-stone-900 text-stone-900 shadow-sm'
                    : 'border-stone-200 bg-stone-50 text-stone-500 hover:bg-stone-100'
                }`}
              >
                 QRIS
              </button>
            </div>

            {paymentMethod === 'CASH' && (
              <div className="mb-4">
                <label className="block text-xs text-stone-600 font-bold mb-1.5">
                  Nominal Uang Tunai (Rp)
                </label>
                
                <input
                  type="text"
                  placeholder="50.000"
                  value={cashPaid ? formatNumberWithDots(cashPaid) : ''}
                  onChange={handleCashInputChange}
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl px-4 py-2.5 text-stone-900 font-bold placeholder-slate-400 focus:outline-none focus:border-stone-900 text-sm tracking-wide shadow-sm"
                />

                <div className="grid grid-cols-3 gap-1.5 mt-2">
                  <button
                    type="button"
                    onClick={() => setCashPaid(totalAmount.toString())}
                    className="py-1 px-2 rounded-lg bg-stone-100 hover:bg-slate-200 text-stone-900 font-bold text-[11px] border border-stone-200 transition active:scale-95"
                  >
                    Uang Pas
                  </button>
                  <button
                    type="button"
                    onClick={() => setCashPaid('50000')}
                    className="py-1 px-2 rounded-lg bg-stone-100 hover:bg-slate-200 text-stone-700 font-bold text-[11px] border border-stone-200 transition active:scale-95"
                  >
                    50.000
                  </button>
                  <button
                    type="button"
                    onClick={() => setCashPaid('100000')}
                    className="py-1 px-2 rounded-lg bg-stone-100 hover:bg-slate-200 text-stone-700 font-bold text-[11px] border border-stone-200 transition active:scale-95"
                  >
                    100.000
                  </button>
                </div>

                {numericCashPaid > 0 && (
                  <p
                    className={`text-xs mt-2 font-bold ${
                      change >= 0 ? 'text-stone-900' : 'text-stone-900'
                    }`}
                  >
                    {change >= 0
                      ? `Kembalian: Rp ${change.toLocaleString('id-ID')}`
                      : `Kurang: Rp ${Math.abs(change).toLocaleString('id-ID')}`}
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={cart.length === 0 || isProcessing}
                onClick={() => handleCheckout('PENDING')}
                className="bg-stone-100 hover:bg-stone-200 disabled:opacity-50 text-stone-800 border border-stone-300 py-3 rounded-xl font-bold text-xs transition active:scale-95"
              >
                Simpan Bill
              </button>
              <button
                disabled={
                  cart.length === 0 ||
                  isProcessing ||
                  (paymentMethod === 'CASH' && numericCashPaid < totalAmount)
                }
                onClick={() => handleCheckout('COMPLETED')}
                className="bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white py-3 rounded-xl font-extrabold text-xs transition active:scale-95 shadow-sm"
              >
                {isProcessing ? 'Memproses...' : 'PROSES BAYAR'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* FLOATING BAR KERANJANG MOBILE */}
      <div className="lg:hidden fixed bottom-4 left-4 right-4 z-40">
        <button
          onClick={() => setIsMobileCartOpen(true)}
          className="w-full bg-stone-900 hover:bg-stone-800 text-white px-5 py-3.5 rounded-2xl shadow-lg flex items-center justify-between transition active:scale-[0.98]"
        >
          <div className="flex items-center gap-3">
            <div className="relative">
              
              {totalItemsCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-stone-100 text-white font-extrabold text-[10px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-stone-900">
                  {totalItemsCount}
                </span>
              )}
            </div>
            <span className="font-bold text-sm">
              {totalItemsCount > 0 ? `${totalItemsCount} Item di Keranjang` : 'Keranjang Kosong'}
            </span>
          </div>
          <span className="font-bold tracking-tight text-sm">
            Rp {totalAmount.toLocaleString('id-ID')}
          </span>
        </button>
      </div>

      {/* DRAWER KERANJANG MOBILE */}
      {isMobileCartOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div
            onClick={() => setIsMobileCartOpen(false)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
          />
          <div className="relative bg-white border-t border-stone-200 rounded-t-3xl p-5 max-h-[90vh] overflow-y-auto shadow-2xl z-10">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2 text-stone-900">
                
                <h2 className="text-lg font-bold text-stone-900">Keranjang Pesanan</h2>
              </div>
              <button
                onClick={() => setIsMobileCartOpen(false)}
                className="text-stone-400 hover:text-stone-600 p-1.5 rounded-lg bg-stone-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-3 mb-4 p-3 bg-stone-50 border border-stone-200 rounded-xl">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setOrderType('DINE_IN')}
                  className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    orderType === 'DINE_IN'
                      ? 'bg-stone-900 text-white shadow-sm'
                      : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-100'
                  }`}
                >
                   Dine In
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType('TAKE_AWAY')}
                  className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    orderType === 'TAKE_AWAY'
                      ? 'bg-stone-900 text-white shadow-sm'
                      : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-100'
                  }`}
                >
                   Take Away
                </button>
              </div>

              <div className="relative">
                
                <input
                  type="text"
                  placeholder="Nama Pelanggan (Opsional)"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full bg-white border border-stone-200 rounded-lg pl-9 pr-3 py-2 text-xs text-stone-800 placeholder-slate-400 focus:outline-none focus:border-stone-900 shadow-sm"
                />
              </div>
            </div>

            <div className="space-y-2.5 max-h-[30vh] overflow-y-auto pr-1 mb-4">
              {cart.length === 0 ? (
                <p className="text-stone-400 text-center py-6 text-sm font-medium">
                  Keranjang masih kosong
                </p>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.id}
                    className="bg-stone-50 rounded-xl p-3 border border-stone-200 shadow-sm space-y-2"
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="font-bold text-sm text-stone-800">{item.name}</h4>
                        <p className="text-xs font-bold text-stone-900 mt-0.5 tabular-nums">
                          Rp {(Number(item.price) * item.quantity).toLocaleString('id-ID')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(item.id, -1)}
                          className="w-8 h-8 rounded-lg bg-slate-200 flex items-center justify-center text-stone-700 hover:bg-slate-300 active:scale-95 transition"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="text-sm font-bold w-5 text-center text-stone-800">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.id, 1)}
                          className="w-8 h-8 rounded-lg bg-slate-200 flex items-center justify-center text-stone-700 hover:bg-slate-300 active:scale-95 transition"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      placeholder="Catatan (misal: Less Ice, No Sugar)"
                      value={item.notes || ''}
                      onChange={(e) => updateItemNote(item.id, e.target.value)}
                      className="w-full bg-white border border-stone-200 rounded-lg px-2.5 py-1.5 text-[11px] text-stone-700 placeholder-stone-400 focus:outline-none focus:border-stone-900"
                    />
                  </div>
                ))
              )}
            </div>

            <div className="pt-3 border-t border-stone-200">
              <div className="flex justify-between items-center mb-3">
                <span className="text-stone-600 font-bold text-sm">Total Tagihan</span>
                <span className="text-xl font-bold tracking-tight text-stone-900">
                  Rp {totalAmount.toLocaleString('id-ID')}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 mb-3">
                <button
                  onClick={() => setPaymentMethod('CASH')}
                  className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition ${
                    paymentMethod === 'CASH'
                      ? 'bg-stone-100 border-stone-900 text-stone-900 shadow-sm'
                      : 'border-stone-200 bg-stone-50 text-stone-500 hover:bg-stone-100'
                  }`}
                >
                   CASH
                </button>
                <button
                  onClick={() => setPaymentMethod('QRIS')}
                  className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition ${
                    paymentMethod === 'QRIS'
                      ? 'bg-stone-100 border-stone-900 text-stone-900 shadow-sm'
                      : 'border-stone-200 bg-stone-50 text-stone-500 hover:bg-stone-100'
                  }`}
                >
                   QRIS
                </button>
              </div>

              {paymentMethod === 'CASH' && (
                <div className="mb-4">
                  <label className="block text-xs text-stone-600 font-bold mb-1.5">
                    Nominal Uang Tunai (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="50.000"
                    value={cashPaid ? formatNumberWithDots(cashPaid) : ''}
                    onChange={handleCashInputChange}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl px-4 py-2.5 text-stone-900 font-bold placeholder-slate-400 focus:outline-none focus:border-stone-900 text-sm tracking-wide shadow-sm"
                  />
                  <div className="grid grid-cols-3 gap-1.5 mt-2">
                    <button
                      type="button"
                      onClick={() => setCashPaid(totalAmount.toString())}
                      className="py-1.5 px-2 rounded-lg bg-stone-100 hover:bg-slate-200 text-stone-900 font-bold text-[11px] border border-stone-200 transition active:scale-95"
                    >
                      Uang Pas
                    </button>
                    <button
                      type="button"
                      onClick={() => setCashPaid('50000')}
                      className="py-1.5 px-2 rounded-lg bg-stone-100 hover:bg-slate-200 text-stone-700 font-bold text-[11px] border border-stone-200 transition active:scale-95"
                    >
                      50.000
                    </button>
                    <button
                      type="button"
                      onClick={() => setCashPaid('100000')}
                      className="py-1.5 px-2 rounded-lg bg-stone-100 hover:bg-slate-200 text-stone-700 font-bold text-[11px] border border-stone-200 transition active:scale-95"
                    >
                      100.000
                    </button>
                  </div>
                  {numericCashPaid > 0 && (
                    <p
                      className={`text-xs mt-2 font-bold ${
                        change >= 0 ? 'text-stone-900' : 'text-stone-900'
                      }`}
                    >
                      {change >= 0
                        ? `Kembalian: Rp ${change.toLocaleString('id-ID')}`
                        : `Kurang: Rp ${Math.abs(change).toLocaleString('id-ID')}`}
                    </p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={cart.length === 0 || isProcessing}
                  onClick={() => handleCheckout('PENDING')}
                  className="bg-stone-100 hover:bg-stone-200 disabled:opacity-50 text-stone-800 border border-stone-300 py-3 rounded-xl font-bold text-xs transition active:scale-95"
                >
                  Simpan Bill
                </button>
                <button
                  disabled={
                    cart.length === 0 ||
                    isProcessing ||
                    (paymentMethod === 'CASH' && numericCashPaid < totalAmount)
                  }
                  onClick={() => handleCheckout('COMPLETED')}
                  className="bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white py-3 rounded-xl font-extrabold text-xs transition active:scale-95 shadow-sm"
                >
                  {isProcessing ? 'Memproses...' : 'PROSES BAYAR'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {lastTransaction && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-stone-200 rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl">
            <CheckCircle size={52} className="text-stone-900 mx-auto mb-3" />
            <h3 className="text-xl font-bold text-stone-800 mb-1">Transaksi Berhasil!</h3>
            <p className="text-stone-500 text-xs mb-1 font-mono">
              ID: {lastTransaction.id}
            </p>
            <div className="bg-stone-50 p-4 rounded-xl mb-5 text-left text-xs space-y-1.5 border border-stone-200">
              <p className="text-stone-800 font-bold">
                Pelanggan: {lastTransaction.customerName || 'Pelanggan'}
              </p>
              <p className="text-stone-800 font-bold">
                Total: Rp {Number(lastTransaction.totalAmount).toLocaleString('id-ID')}
              </p>
              <p className="text-stone-600 font-semibold">Metode: {lastTransaction.paymentMethod}</p>
            </div>
            <button
              onClick={() => setLastTransaction(null)}
              className="w-full bg-stone-900 hover:bg-stone-800 text-white font-extrabold py-3 rounded-xl text-sm transition active:scale-95 shadow-sm"
            >
              Tutup & Pesanan Baru
            </button>
          </div>
        </div>
      )}

      {/* MODAL OMSET HARIAN & RIWAYAT TRANSAKSI (KASIR & OWNER) */}
      {isHistoryOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl">
            <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                
                <h3 className="text-lg sm:text-xl font-bold text-stone-900">Omset Harian & Riwayat</h3>
              </div>
              <button
                onClick={() => setIsHistoryOpen(false)}
                className="text-stone-400 hover:text-stone-600 p-1.5 rounded-lg bg-stone-100"
              >
                <X size={20} />
              </button>
            </div>

            {/* Summary Omset Hari Ini & Filter */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              <div className="bg-stone-100 border border-stone-200 rounded-xl p-3.5">
                <p className="text-[11px] font-extrabold uppercase text-stone-900 tracking-wider">Omset Hari Ini</p>
                <p className="text-xl font-bold tracking-tight text-stone-900 mt-0.5 tabular-nums">
                  Rp {(historyData?.summary?.todayOmset || 0).toLocaleString('id-ID')}
                </p>
                <p className="text-[11px] text-stone-500 font-medium mt-0.5">
                  CASH: Rp {(historyData?.summary?.todayCash || 0).toLocaleString('id-ID')} · QRIS: Rp {(historyData?.summary?.todayQris || 0).toLocaleString('id-ID')}
                </p>
              </div>

              <div className="bg-stone-50 border border-stone-200 rounded-xl p-3.5">
                <p className="text-[11px] font-extrabold uppercase text-stone-500 tracking-wider">
                  Omset Periode Dipilih
                </p>
                <p className="text-xl font-bold tracking-tight text-stone-900 mt-0.5 tabular-nums">
                  Rp {(historyData?.summary?.totalOmset || 0).toLocaleString('id-ID')}
                </p>
                <p className="text-[11px] text-stone-500 font-medium mt-0.5">
                  CASH: Rp {(historyData?.summary?.totalCash || 0).toLocaleString('id-ID')} · QRIS: Rp {(historyData?.summary?.totalQris || 0).toLocaleString('id-ID')}
                </p>
              </div>
            </div>

            {/* Filter Tanggal / Bulan */}
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <div className="flex bg-stone-100 rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => setHistoryFilterMode('DATE')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    historyFilterMode === 'DATE' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
                  }`}
                >
                  Tanggal
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryFilterMode('MONTH')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    historyFilterMode === 'MONTH' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
                  }`}
                >
                  Bulan
                </button>
              </div>

              <div className="flex items-center gap-2 bg-stone-50 border border-stone-200 rounded-xl px-3 py-1.5">
                
                {historyFilterMode === 'DATE' ? (
                  <input
                    type="date"
                    value={historyDate}
                    onChange={(e) => setHistoryDate(e.target.value)}
                    className="bg-transparent text-xs font-bold text-stone-800 focus:outline-none cursor-pointer"
                  />
                ) : (
                  <input
                    type="month"
                    value={historyMonthYear}
                    onChange={(e) => setHistoryMonthYear(e.target.value)}
                    className="bg-transparent text-xs font-bold text-stone-800 focus:outline-none cursor-pointer"
                  />
                )}
              </div>
            </div>

            {/* Daftar Riwayat Transaksi */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 pr-1">
              {historyLoading ? (
                <p className="text-center py-10 text-stone-400 text-sm">Memuat riwayat transaksi...</p>
              ) : !historyData?.transactions || historyData.transactions.length === 0 ? (
                <p className="text-center py-10 text-stone-400 text-sm">
                  Belum ada transaksi pada periode ini
                </p>
              ) : (
                historyData.transactions.map((trx: any) => (
                  <div key={trx.id} className="py-3 flex justify-between items-start gap-3">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-sm text-stone-900">{trx.customerName}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          trx.paymentMethod === 'QRIS'
                            ? 'bg-stone-100 text-stone-900 border border-stone-300'
                            : 'bg-stone-100 text-stone-900 border border-stone-300'
                        }`}>
                          {trx.paymentMethod}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-stone-100 text-stone-600 border border-stone-200">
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
                    <div className="text-right shrink-0">
                      <span className="font-bold tracking-tight text-stone-900 text-sm whitespace-nowrap tabular-nums block">
                        Rp {Number(trx.totalAmount).toLocaleString('id-ID')}
                      </span>
                      {trx.cashAmount != null && (
                        <span className="text-[11px] text-stone-500 tabular-nums block">
                          Bayar: Rp {Number(trx.cashAmount).toLocaleString('id-ID')}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      {/* MODAL BILL PENDING (OPEN BILL) */}
      {isPendingModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 max-w-lg w-full max-h-[85vh] flex flex-col shadow-2xl">
            <div className="flex justify-between items-center mb-4 pb-3 border-b border-stone-100">
              <h3 className="text-lg font-bold text-stone-900">
                Bill Pending ({pendingBills.length})
              </h3>
              <button
                onClick={() => setIsPendingModalOpen(false)}
                className="text-stone-400 hover:text-stone-600 p-1.5 rounded-lg bg-stone-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-stone-100">
              {pendingBills.length === 0 ? (
                <p className="text-center py-10 text-stone-400 text-sm">
                  Tidak ada bill pending saat ini
                </p>
              ) : (
                pendingBills.map((bill) => (
                  <div key={bill.id} className="py-3 flex justify-between items-center gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-stone-900">{bill.customerName || 'Pelanggan'}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-stone-100 text-stone-600">
                          {bill.orderType === 'TAKE_AWAY' ? 'Take Away' : 'Dine In'}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-0.5">
                        {bill.items?.map((i: any) => `${i.menu?.name || 'Menu'} x${i.quantity}`).join(', ')}
                      </p>
                      <p className="text-xs font-bold text-stone-900 mt-0.5 tabular-nums">
                        Rp {Number(bill.totalAmount).toLocaleString('id-ID')}
                      </p>
                    </div>
                    <button
                      onClick={() => loadPendingBillToCart(bill)}
                      className="bg-stone-900 hover:bg-stone-800 text-white px-3 py-2 rounded-xl text-xs font-bold shrink-0 transition active:scale-95"
                    >
                      Buka / Bayar
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      {/* MODAL PEMBERITAHUAN BILL PENDING */}
      {pendingSavedInfo && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-stone-200 rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl">
            <h3 className="text-lg font-bold text-stone-900 mb-1">Disimpan ke Bill Pending</h3>
            <p className="text-xs text-stone-500 mb-4">
              Pesanan atas nama <span className="font-bold text-stone-900">{pendingSavedInfo.customerName}</span> sebesar{' '}
              <span className="font-bold text-stone-900 tabular-nums">Rp {pendingSavedInfo.totalAmount.toLocaleString('id-ID')}</span> berhasil disimpan.
            </p>
            <button
              onClick={() => setPendingSavedInfo(null)}
              className="w-full bg-stone-900 hover:bg-stone-800 text-white font-bold py-3 rounded-xl text-sm transition active:scale-95"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
};