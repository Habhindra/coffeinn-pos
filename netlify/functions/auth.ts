import { Handler } from '@netlify/functions';
import { PrismaClient } from '@prisma/client';

declare global {
  var prisma: PrismaClient | undefined;
}

const prisma = global.prisma || new PrismaClient({ log: ['error'] });
if (process.env.NODE_ENV !== 'production') global.prisma = prisma;

export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Method Not Allowed' }),
    };
  }

  try {
    const { pin } = JSON.parse(event.body || '{}');

    if (!pin) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ success: false, message: 'PIN wajib diisi' }),
      };
    }

    // Pencarian PIN ke Database User
    const user = await prisma.user.findFirst({
      where: { pin: pin.toString() },
    });

    if (user) {
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          success: true,
          user: { id: user.id, name: user.name, role: user.role },
        }),
      };
    }

    // Jika PIN tidak cocok
    return {
      statusCode: 401,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: false, message: 'PIN Salah! Silakan coba lagi.' }),
    };
  } catch (error: any) {
    console.error('Error Auth PIN Function:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: false, message: 'Terjadi kesalahan server' }),
    };
  }
};