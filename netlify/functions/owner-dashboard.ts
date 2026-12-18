import { Handler } from '@netlify/functions';
import { PrismaClient } from '@prisma/client';

declare global {
  var prisma: PrismaClient | undefined;
}

const prisma = global.prisma || new PrismaClient({ log: ['error'] });
if (process.env.NODE_ENV !== 'production') global.prisma = prisma;

export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'GET') {
    return { 
      statusCode: 405, 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Method Not Allowed' }) 
    };
  }

  try {
    const params = event.queryStringParameters || {};
    const now = new Date();

    // Handling aman jika parameter kosong atau invalid
    let selectedMonth = params.month ? parseInt(params.month, 10) - 1 : now.getMonth();
    let selectedYear = params.year ? parseInt(params.year, 10) : now.getFullYear();

    if (isNaN(selectedMonth) || selectedMonth < 0 || selectedMonth > 11) {
      selectedMonth = now.getMonth();
    }
    if (isNaN(selectedYear) || selectedYear < 2000) {
      selectedYear = now.getFullYear();
    }

    // Awal & Akhir Bulan yang Dipilih (atau Tanggal spesifik jika params.date dikirim)
    let startOfPeriod: Date;
    let endOfPeriod: Date;

    if (params.date) {
      // Format YYYY-MM-DD
      startOfPeriod = new Date(`${params.date}T00:00:00.000+07:00`);
      endOfPeriod = new Date(`${params.date}T23:59:59.999+07:00`);
    } else {
      startOfPeriod = new Date(selectedYear, selectedMonth, 1);
      endOfPeriod = new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59, 999);
    }

    // Awal & Akhir Hari Ini (WIB / UTC+7)
    const nowWib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
    const todayStr = nowWib.toISOString().slice(0, 10);
    const startOfToday = new Date(`${todayStr}T00:00:00.000+07:00`);
    const endOfToday = new Date(`${todayStr}T23:59:59.999+07:00`);

    // 1. Ambil Transaksi Penjualan (COMPLETED) sesuai periode
    const transactions = await prisma.transaction.findMany({
      where: {
        status: 'COMPLETED',
        createdAt: {
          gte: startOfPeriod,
          lte: endOfPeriod,
        },
      },
      include: {
        items: {
          include: { menu: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // 1b. Ambil Transaksi Hari Ini (COMPLETED) untuk Total Omset Harian
    const todayTransactions = await prisma.transaction.findMany({
      where: {
        status: 'COMPLETED',
        createdAt: {
          gte: startOfToday,
          lte: endOfToday,
        },
      },
      select: {
        totalAmount: true,
        paymentMethod: true,
      },
    });

    const todayOmset = todayTransactions.reduce((sum, t) => sum + Number(t.totalAmount || 0), 0);
    const todayCash = todayTransactions
      .filter((t) => t.paymentMethod === 'CASH')
      .reduce((sum, t) => sum + Number(t.totalAmount || 0), 0);
    const todayQris = todayTransactions
      .filter((t) => t.paymentMethod === 'QRIS')
      .reduce((sum, t) => sum + Number(t.totalAmount || 0), 0);

    // 2. Ambil Data Pengeluaran (Expense) jika tabel Expense ada
    let expenses: any[] = [];
    try {
      expenses = await prisma.expense.findMany({
        where: {
          date: {
            gte: startOfPeriod,
            lte: endOfPeriod,
          },
        },
      });
    } catch (expErr) {
      console.warn('Tabel Expense belum ada atau tidak dapat diakses, lanjut dengan array kosong.');
    }

    let totalOmset = 0;
    let totalCash = 0;
    let totalQris = 0;
    let totalHpp = 0;
    const menuSalesMap: { [key: string]: { name: string; qty: number; totalSales: number } } = {};

    transactions.forEach((trx) => {
      const amount = Number(trx.totalAmount || 0);
      totalOmset += amount;
      if (trx.paymentMethod === 'QRIS') {
        totalQris += amount;
      } else {
        totalCash += amount;
      }

      if (trx.items && Array.isArray(trx.items)) {
        trx.items.forEach((item) => {
          const itemHpp = Number(item.hppAtSale || item.menu?.hpp || 0) * item.quantity;
          totalHpp += itemHpp;

          const menuName = item.menu?.name || 'Menu';
          if (!menuSalesMap[menuName]) {
            menuSalesMap[menuName] = { name: menuName, qty: 0, totalSales: 0 };
          }
          menuSalesMap[menuName].qty += item.quantity;
          menuSalesMap[menuName].totalSales += Number(item.priceAtSale || item.menu?.price || 0) * item.quantity;
        });
      }
    });

    const totalPengeluaran = expenses.reduce((sum, exp) => sum + Number(exp.amount || 0), 0);
    const labaKotor = totalOmset - totalHpp;
    const labaBersihRiil = labaKotor - totalPengeluaran;

    const bestSellers = Object.values(menuSalesMap)
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        selectedPeriod: {
          month: selectedMonth + 1,
          year: selectedYear,
        },
        summary: {
          totalOmset,
          totalCash,
          totalQris,
          totalHpp,
          labaKotor,
          totalPengeluaran,
          labaBersihRiil,
          todayOmset,
          todayCash,
          todayQris,
          todayTransactionCount: todayTransactions.length,
        },
        bestSellers,
        transactionCount: transactions.length,
        transactions: transactions.map((trx) => ({
          id: trx.id,
          customerName: trx.customerName || 'Pelanggan',
          orderType: trx.orderType || 'DINE_IN',
          totalAmount: Number(trx.totalAmount || 0),
          paymentMethod: trx.paymentMethod,
          cashAmount: trx.cashAmount ? Number(trx.cashAmount) : null,
          changeAmount: trx.changeAmount ? Number(trx.changeAmount) : null,
          createdAt: trx.createdAt,
          items: trx.items.map((item) => ({
            name: item.menu?.name || 'Menu',
            quantity: item.quantity,
            price: Number(item.priceAtSale || item.menu?.price || 0),
            notes: item.notes || null,
          })),
        })),
      }),
    };
  } catch (error: any) {
    console.error('Error Owner Dashboard Function:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Gagal memuat data dashboard', error: error.message }),
    };
  }
};