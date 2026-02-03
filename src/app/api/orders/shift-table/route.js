// src/app/api/orders/shift-table/route.js
import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Order from '@/models/Order';
import Table from '@/models/Table';
import { requireAuth, handleAuthError } from '@/lib/auth';

export async function PUT(request) {
  try {
    // const user = await requireAuth(request);
    await connectDB();

    const { orderId, newTableId, newTableNumber } = await request.json();

    // Validate input
    if (!orderId || !newTableId || !newTableNumber) {
      return NextResponse.json(
        { success: false, error: 'Order ID, new table ID, and new table number are required' },
        { status: 400 }
      );
    }

    // Verify table exists
    const table = await Table.findById(newTableId);
    if (!table) {
      return NextResponse.json(
        { success: false, error: 'Table not found' },
        { status: 404 }
      );
    }

    // Update order
    const result = await Order.findByIdAndUpdate(
      orderId,
      {
        $set: {
          tableId: newTableId,
          tableNumber: newTableNumber,
        },
      },
      { new: true }
    );

    if (!result) {
      return NextResponse.json(
        { success: false, error: 'Order not found' },
        { status: 404 }
      );
    }

    console.log(`Order ${orderId} shifted to table ${newTableNumber}`);

    return NextResponse.json(
      {
        success: true,
        message: `Order shifted to table ${newTableNumber}`,
        data: result,
      },
      { status: 200 }
    );
  } catch (error) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
      return handleAuthError(error);
    }

    console.error('Shift order error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}