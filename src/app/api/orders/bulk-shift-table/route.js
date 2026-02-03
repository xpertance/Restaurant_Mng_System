// src/app/api/orders/bulk-shift-table/route.js
import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Order from '@/models/Order';
import Table from '@/models/Table';
import { requireAuth, handleAuthError } from '@/lib/auth';

export async function PUT(request) {
  try {
    await connectDB();

    const { orderIds, newTableId, newTableNumber } = await request.json();

    if (!orderIds || !Array.isArray(orderIds) || orderIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Order IDs are required' },
        { status: 400 }
      );
    }
    if (!newTableId || !newTableNumber) {
      return NextResponse.json(
        { success: false, error: 'New table ID and number are required' },
        { status: 400 }
      );
    }

    const table = await Table.findById(newTableId);
    if (!table) {
      return NextResponse.json(
        { success: false, error: 'Table not found' },
        { status: 404 }
      );
    }

    const result = await Order.updateMany(
      { _id: { $in: orderIds } },
      {
        $set: {
          tableId: newTableId,
          tableNumber: newTableNumber,
        },
      }
    );

    console.log(`Shifted ${result.modifiedCount} orders to table ${newTableNumber}`);

    return NextResponse.json(
      {
        success: true,
        message: `${result.modifiedCount} orders shifted to table ${newTableNumber}`,
        data: {
          modifiedCount: result.modifiedCount,
          matchedCount: result.matchedCount,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
      return handleAuthError(error);
    }

    console.error('Bulk shift orders error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}