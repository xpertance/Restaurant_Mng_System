// src/app/api/orders/[id]/route.js
import { NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import Order from '@/models/Order'
import { requireAuth, handleAuthError } from '@/lib/auth'

// GET single order
export async function GET(request, { params }) {
  try {
    await requireAuth(request)
    await connectDB()

    const { id } = await params

    const order = await Order.findById(id)
      .populate('table', 'tableNumber location floor')
      .populate('session')
      .populate('createdBy', 'name role')
      .populate('servedBy', 'name')
      .populate('approvedBy', 'name')
      .populate('items.menuItem', 'name image category')
      .lean()

    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Order not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      {
        success: true,
        data: { order }
      },
      { status: 200 }
    )

  } catch (error) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
      return handleAuthError(error)
    }

    console.error('Get order error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT - Update order
// PUT - Update order (items, quantities, notes, discounts, etc.)
export async function PUT(request, { params }) {
  try {
    await connectDB();

    const { id } = await params; // FIXED
    const data = await request.json();
    console.log("idddddddddddddd", id)
    const order = await Order.findById(id);
    if (!order) {
      return NextResponse.json({ success: false, error: "Order not found" }, { status: 404 });
    }

    // Update items
    if (data.items) {
      if (!Array.isArray(data.items)) {
        return NextResponse.json({ success: false, error: "Items must be an array" }, { status: 400 });
      }

      order.items = data.items;
    }

    // Update payment + discount + notes
    const allowed = ["notes", "discount", "discountType", "discountReason", "paymentStatus", "paymentMode"];
    allowed.forEach(f => {
      if (data[f] !== undefined) order[f] = data[f];
    });

    // Recalculate totals
    order.calculateTotals();
    await order.save();

    return NextResponse.json(
      { success: true, message: "Order updated", data: { order } },
      { status: 200 }
    );

  } catch (e) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}


// DELETE order (cancel)
// DELETE order (direct remove)
export async function DELETE(request, { params }) {
  try {
    await connectDB();

    const { id } = await params; // FIXED — no await

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Order ID missing" },
        { status: 400 }
      );
    }

    // Direct delete
    const deletedOrder = await Order.findByIdAndDelete(id);

    if (!deletedOrder) {
      return NextResponse.json(
        { success: false, error: "Order not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Order deleted successfully",
        data: deletedOrder
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("Delete order error:", error);

    return NextResponse.json(
      { success: false, error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}
