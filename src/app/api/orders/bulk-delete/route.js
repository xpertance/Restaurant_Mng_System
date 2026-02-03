// src/app/api/orders/bulk-delete/route.js
import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Order from '@/models/Order';
import { requireAuth, handleAuthError } from '@/lib/auth';

export async function DELETE(request) {
  try {
    await connectDB();

    const { orderIds } = await request.json();

    if (!orderIds || !Array.isArray(orderIds) || orderIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Order IDs are required' },
        { status: 400 }
      );
    }

    const result = await Order.deleteMany({ _id: { $in: orderIds } });

    console.log(`Deleted ${result.deletedCount} orders`);

    return NextResponse.json(
      {
        success: true,
        message: `${result.deletedCount} orders deleted`,
        data: {
          deletedCount: result.deletedCount,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
      return handleAuthError(error);
    }

    console.error('Bulk delete orders error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}