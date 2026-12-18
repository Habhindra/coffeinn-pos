import { Handler } from '@netlify/functions';
import { PrismaClient, PaymentMethod, OrderStatus } from '@prisma/client';

declare global {
  var prisma: PrismaClient | undefined;
}

const prisma = global.prisma || new PrismaClient({ log: ['error'] });
if (process.env.NODE_ENV !== 'production') global.prisma = prisma;

export const handler: Handler = async (event) => {
  const method = event.httpMethod;

  try {
    if (method === 'GET') {
      const statusParam = event.queryStringParameters?.status;
      const whereClause = statusParam === 'PENDING' ? { status: OrderStatus.PENDING } : {};

      const transactions = await prisma.transaction.findMany({
        where: whereClause,
        include: {
          items: {
            include: { menu: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(transactions),
      };
    }

    if (method === 'POST') {
      const body = JSON.parse(event.body || '{}');
      const { paymentMethod, customerName, orderType, items, totalAmount, cashPaid, changeAmount, status } = body;

      if (!items || !items.length) {
        return {
          statusCode: 400,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: 'Keranjang belanja tidak boleh kosong' }),
        };
      }

      const validPaymentMethod = paymentMethod === 'QRIS' ? PaymentMethod.QRIS : PaymentMethod.CASH;
      const orderStatus = status === 'PENDING' ? OrderStatus.PENDING : OrderStatus.COMPLETED;

      const transaction = await prisma.transaction.create({
        data: {
          customerName: customerName || '-',
          orderType: orderType === 'TAKE_AWAY' ? 'TAKE_AWAY' : 'DINE_IN',
          paymentMethod: validPaymentMethod,
          totalAmount: parseFloat(totalAmount),
          cashAmount: cashPaid != null ? parseFloat(cashPaid) : null,
          changeAmount: changeAmount != null ? parseFloat(changeAmount) : null,
          status: orderStatus,
          items: {
            create: items.map((item: any) => ({
              menuId: item.menuId || item.id,
              quantity: parseInt(item.quantity),
              priceAtSale: parseFloat(item.price),
              hppAtSale: parseFloat(item.hpp || 0),
              notes: item.notes ? String(item.notes) : null,
            })),
          },
        },
        include: {
          items: true,
        },
      });

      return {
        statusCode: 201,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ success: true, transaction }),
      };
    }

    if (method === 'PUT') {
      const body = JSON.parse(event.body || '{}');
      const { id, paymentMethod, customerName, orderType, items, totalAmount, cashPaid, changeAmount, status } = body;

      if (!id) {
        return {
          statusCode: 400,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: 'ID Transaksi diperlukan' }),
        };
      }

      const validPaymentMethod = paymentMethod === 'QRIS' ? PaymentMethod.QRIS : PaymentMethod.CASH;
      const orderStatus = status === 'PENDING' ? OrderStatus.PENDING : OrderStatus.COMPLETED;

      const transaction = await prisma.transaction.update({
        where: { id },
        data: {
          customerName: customerName || '-',
          orderType: orderType === 'TAKE_AWAY' ? 'TAKE_AWAY' : 'DINE_IN',
          paymentMethod: validPaymentMethod,
          totalAmount: parseFloat(totalAmount),
          cashAmount: cashPaid != null ? parseFloat(cashPaid) : null,
          changeAmount: changeAmount != null ? parseFloat(changeAmount) : null,
          status: orderStatus,
          ...(items && items.length > 0
            ? {
                items: {
                  deleteMany: {},
                  create: items.map((item: any) => ({
                    menuId: item.menuId || item.id,
                    quantity: parseInt(item.quantity),
                    priceAtSale: parseFloat(item.price),
                    hppAtSale: parseFloat(item.hpp || 0),
                    notes: item.notes ? String(item.notes) : null,
                  })),
                },
              }
            : {}),
        },
        include: {
          items: true,
        },
      });

      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ success: true, transaction }),
      };
    }

    return { statusCode: 405, body: 'Method Not Allowed' };
  } catch (error: any) {
    console.error('Error Transactions Function:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Gagal memproses transaksi',
        error: error.message || String(error),
      }),
    };
  }
};