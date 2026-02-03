'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAdmin } from '@/context/AdminContext';
import AdminSidebar from '@/components/admin/AdminSidebar';
import toast from 'react-hot-toast';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { format, parseISO } from 'date-fns';
import Papa from 'papaparse';

export default function OrderReportPage() {
  const router = useRouter();
  const { isAuthenticated, adminFetch, loading: authLoading } = useAdmin();
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [fromDate, setFromDate] = useState(new Date());
  const [toDate, setToDate] = useState(new Date());
  const [orders, setOrders] = useState([]);
  const [itemSummary, setItemSummary] = useState({});
  const [menuItemsCache, setMenuItemsCache] = useState({});
  const [viewMode, setViewMode] = useState('orders'); // 'orders' or 'items'
  const [expandedOrder, setExpandedOrder] = useState(null);

  // Auth check
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/admin/login');
    }
  }, [isAuthenticated, authLoading, router]);

  // Fetch orders and menu items
  const fetchReportData = async () => {
    if (!isAuthenticated) return;

    try {
      setLoading(true);

      // Format dates for API
      const from = format(fromDate, 'yyyy-MM-dd');
      const to = format(toDate, 'yyyy-MM-dd');
      const response = await adminFetch(
        `/api/orders?fromDate=${from}&toDate=${to}&populate=true`
      );
      const data = await response.json();

      if (!data.success) {
        toast.error(data.error || 'Failed to fetch orders');
        setLoading(false);
        return;
      }

      const fetchedOrders = data.data.orders;

      // Fetch menu item details
      const menuItemIds = new Set();
      fetchedOrders.forEach((order) =>
        order.items.forEach((item) => menuItemIds.add(item.menuItem))
      );

      const menuItems = {};
      for (const id of menuItemIds) {
        if (!menuItemsCache[id]) {
          const itemResponse = await adminFetch(`/api/menu/items/${id}`);
          const itemData = await itemResponse.json();
          if (itemData.success) {
            menuItems[id] = itemData.data.item;
          }
        }
        menuItems[id] = menuItemsCache[id] || {};
      }

      setMenuItemsCache((prev) => ({ ...prev, ...menuItems }));

      // Calculate item summary
      const summary = {};
      fetchedOrders.forEach((order) => {
        order.items.forEach((item) => {
          const itemName = menuItems[item.menuItem]?.name || item.name;
          if (!summary[itemName]) {
            summary[itemName] = { quantity: 0, total: 0 };
          }
          summary[itemName].quantity += item.quantity;
          summary[itemName].total += item.subtotal;
        });
      });

      setOrders(fetchedOrders);
      setItemSummary(summary);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching report data:', error);
      toast.error('Failed to fetch report data');
      setLoading(false);
    }
  };

  // Fetch data when dates change
  useEffect(() => {
    if (isAuthenticated) {
      fetchReportData();
    }
  }, [fromDate, toDate, isAuthenticated]);

  // Calculate statistics
  const calculateStats = () => {
    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((sum, order) => sum + (order.total || 0), 0);
    const totalTax = orders.reduce((sum, order) => sum + (order.tax || 0), 0);
    const totalSubtotal = orders.reduce((sum, order) => sum + (order.subtotal || 0), 0);
    
    const completedOrders = orders.filter(o => o.status === 'completed').length;
    const pendingOrders = orders.filter(o => ['pending', 'confirmed', 'preparing'].includes(o.status)).length;
    const cancelledOrders = orders.filter(o => o.status === 'cancelled').length;
    
    const cashOrders = orders.filter(o => o.paymentMode === 'cash');
    const onlineOrders = orders.filter(o => o.paymentMode === 'online' || o.paymentMode === 'card');
    const splitOrders = orders.filter(o => o.paymentMode === 'split');
    
    const cashRevenue = cashOrders.reduce((sum, order) => sum + (order.cashAmount || order.total || 0), 0);
    const onlineRevenue = onlineOrders.reduce((sum, order) => sum + (order.onlineAmount || order.total || 0), 0);
    const splitRevenue = splitOrders.reduce((sum, order) => sum + (order.total || 0), 0);

    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    const totalItemsSold = Object.values(itemSummary).reduce((sum, item) => sum + item.quantity, 0);
    
    return {
      totalOrders,
      totalRevenue,
      totalTax,
      totalSubtotal,
      completedOrders,
      pendingOrders,
      cancelledOrders,
      cashOrders: cashOrders.length,
      onlineOrders: onlineOrders.length,
      splitOrders: splitOrders.length,
      cashRevenue,
      onlineRevenue,
      splitRevenue,
      averageOrderValue,
      totalItemsSold
    };
  };

  const stats = calculateStats();

  // Export to CSV
  const exportToCSV = () => {
    // Orders CSV
    const ordersData = orders.map((order) => ({
      OrderNumber: order.orderNumber,
      Table: order.tableNumber,
      Date: format(parseISO(order.createdAt), 'dd-MM-yyyy HH:mm'),
      Items: order.items
        .map(
          (item) =>
            `${menuItemsCache[item.menuItem]?.name || item.name} (Qty: ${
              item.quantity
            })`
        )
        .join(', '),
      Subtotal: order.subtotal.toFixed(2),
      Tax: order.tax.toFixed(2),
      Discount: order.discount || 0,
      ACCharge: order.acCharge || 0,
      Total: order.total.toFixed(2),
      Status: order.status,
      PaymentStatus: order.paymentStatus,
      PaymentMode: order.paymentMode || 'N/A',
      CashAmount: order.cashAmount || 0,
      OnlineAmount: order.onlineAmount || 0,
    }));

    // Item Summary CSV
    const summaryData = Object.entries(itemSummary).map(([name, data]) => ({
      ItemName: name,
      QuantitySold: data.quantity,
      TotalAmount: data.total.toFixed(2),
    }));

    // Generate CSV files
    const ordersCSV = Papa.unparse(ordersData);
    const summaryCSV = Papa.unparse(summaryData);

    // Download Orders CSV
    const ordersBlob = new Blob([ordersCSV], { type: 'text/csv;charset=utf-8;' });
    const ordersLink = document.createElement('a');
    ordersLink.href = URL.createObjectURL(ordersBlob);
    ordersLink.download = `orders_report_${format(fromDate, 'yyyy-MM-dd')}_to_${format(
      toDate,
      'yyyy-MM-dd'
    )}.csv`;
    ordersLink.click();

    // Download Summary CSV
    const summaryBlob = new Blob([summaryCSV], { type: 'text/csv;charset=utf-8;' });
    const summaryLink = document.createElement('a');
    summaryLink.href = URL.createObjectURL(summaryBlob);
    summaryLink.download = `item_summary_${format(fromDate, 'yyyy-MM-dd')}_to_${format(
      toDate,
      'yyyy-MM-dd'
    )}.csv`;
    summaryLink.click();

    toast.success('Reports exported to CSV');
  };

  // Export to PDF (Print)
  const exportToPDF = () => {
    window.print();
    toast.success('Print dialog opened');
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800 border-green-300';
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'confirmed': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'preparing': return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'cancelled': return 'bg-red-100 text-red-800 border-red-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-700 font-semibold">Loading report data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 overflow-hidden">
      <AdminSidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      <div
        className={`flex-1 flex flex-col transition-all duration-300 ${
          sidebarOpen ? 'lg:ml-64' : 'lg:ml-20'
        }`}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 shadow-lg">
          <div className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-white mb-1">📊 Order Report</h1>
                <p className="text-blue-100 text-sm">Comprehensive sales and order analytics</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm text-blue-100">
                  {format(new Date(), 'dd MMM yyyy, HH:mm')}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Date Range & Actions */}
        <div className="bg-white border-b border-gray-200 shadow-sm">
          <div className="p-4">
            <div className="flex flex-col lg:flex-row lg:items-center gap-4">
              <div className="flex flex-col sm:flex-row gap-3 flex-1">
                <div className="flex items-center gap-2 bg-gray-50 px-4 py-2 rounded-lg border border-gray-200">
                  <label className="font-semibold text-gray-700 text-sm whitespace-nowrap">From:</label>
                  <DatePicker
                    selected={fromDate}
                    onChange={(date) => setFromDate(date)}
                    dateFormat="dd-MM-yyyy"
                    className="bg-white border border-gray-300 px-3 py-1.5 rounded-lg focus:outline-none focus:border-blue-500 text-sm"
                  />
                </div>
                <div className="flex items-center gap-2 bg-gray-50 px-4 py-2 rounded-lg border border-gray-200">
                  <label className="font-semibold text-gray-700 text-sm whitespace-nowrap">To:</label>
                  <DatePicker
                    selected={toDate}
                    onChange={(date) => setToDate(date)}
                    dateFormat="dd-MM-yyyy"
                    className="bg-white border border-gray-300 px-3 py-1.5 rounded-lg focus:outline-none focus:border-blue-500 text-sm"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={fetchReportData}
                  className="flex items-center gap-2 bg-blue-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-600 transition-all shadow-md hover:shadow-lg text-sm"
                >
                  <span>🔄</span>
                  <span>Refresh</span>
                </button>
                <button
                  onClick={exportToCSV}
                  className="flex items-center gap-2 bg-green-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-green-600 transition-all shadow-md hover:shadow-lg text-sm"
                >
                  <span>📊</span>
                  <span className="hidden sm:inline">Export CSV</span>
                  <span className="sm:hidden">CSV</span>
                </button>
                <button
                  onClick={exportToPDF}
                  className="flex items-center gap-2 bg-purple-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-purple-600 transition-all shadow-md hover:shadow-lg text-sm"
                >
                  <span>🖨️</span>
                  <span className="hidden sm:inline">Print</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="p-4 overflow-y-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 mb-6">
            {/* Total Revenue */}
            <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl shadow-lg p-4 text-white">
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl">💰</span>
                <span className="text-xs opacity-90">Revenue</span>
              </div>
              <div className="text-2xl font-bold">₹{stats.totalRevenue.toFixed(0)}</div>
              <div className="text-xs opacity-90 mt-1">Total Sales</div>
            </div>

            {/* Total Orders */}
            <div className="bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg p-4 text-white">
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl">📦</span>
                <span className="text-xs opacity-90">Orders</span>
              </div>
              <div className="text-2xl font-bold">{stats.totalOrders}</div>
              <div className="text-xs opacity-90 mt-1">Total Count</div>
            </div>

            {/* Average Order */}
            <div className="bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl shadow-lg p-4 text-white">
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl">📈</span>
                <span className="text-xs opacity-90">Average</span>
              </div>
              <div className="text-2xl font-bold">₹{stats.averageOrderValue.toFixed(0)}</div>
              <div className="text-xs opacity-90 mt-1">Per Order</div>
            </div>

            {/* Items Sold */}
            <div className="bg-gradient-to-br from-orange-500 to-red-600 rounded-xl shadow-lg p-4 text-white">
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl">🍽️</span>
                <span className="text-xs opacity-90">Items</span>
              </div>
              <div className="text-2xl font-bold">{stats.totalItemsSold}</div>
              <div className="text-xs opacity-90 mt-1">Total Sold</div>
            </div>

            {/* Tax Collected */}
            <div className="bg-gradient-to-br from-yellow-500 to-amber-600 rounded-xl shadow-lg p-4 text-white">
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl">🧾</span>
                <span className="text-xs opacity-90">Tax</span>
              </div>
              <div className="text-2xl font-bold">₹{stats.totalTax.toFixed(0)}</div>
              <div className="text-xs opacity-90 mt-1">Collected</div>
            </div>
          </div>

          {/* Order Status & Payment Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
            {/* Order Status Breakdown */}
            <div className="bg-white rounded-xl shadow-md border border-gray-200 p-4">
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                <span>📊</span> Order Status Breakdown
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span className="font-semibold text-gray-700">Completed</span>
                  </div>
                  <span className="text-xl font-bold text-green-600">{stats.completedOrders}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                    <span className="font-semibold text-gray-700">Pending</span>
                  </div>
                  <span className="text-xl font-bold text-yellow-600">{stats.pendingOrders}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                    <span className="font-semibold text-gray-700">Cancelled</span>
                  </div>
                  <span className="text-xl font-bold text-red-600">{stats.cancelledOrders}</span>
                </div>
              </div>
            </div>

            {/* Payment Mode Breakdown */}
            <div className="bg-white rounded-xl shadow-md border border-gray-200 p-4">
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                <span>💳</span> Payment Mode Analysis
              </h3>
              <div className="space-y-3">
                <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-gray-700">💵 Cash</span>
                    <span className="text-sm text-gray-600">{stats.cashOrders} orders</span>
                  </div>
                  <div className="text-xl font-bold text-blue-600">₹{stats.cashRevenue.toFixed(0)}</div>
                </div>
                <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-gray-700">💳 Online/Card</span>
                    <span className="text-sm text-gray-600">{stats.onlineOrders} orders</span>
                  </div>
                  <div className="text-xl font-bold text-purple-600">₹{stats.onlineRevenue.toFixed(0)}</div>
                </div>
                <div className="p-3 bg-orange-50 rounded-lg border border-orange-200">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-gray-700">🔀 Split Payment</span>
                    <span className="text-sm text-gray-600">{stats.splitOrders} orders</span>
                  </div>
                  <div className="text-xl font-bold text-orange-600">₹{stats.splitRevenue.toFixed(0)}</div>
                </div>
              </div>
            </div>
          </div>

          {/* View Toggle */}
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setViewMode('orders')}
              className={`flex-1 sm:flex-none px-6 py-2 rounded-lg font-semibold transition-all ${
                viewMode === 'orders'
                  ? 'bg-blue-500 text-white shadow-md'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              📋 Orders ({orders.length})
            </button>
            <button
              onClick={() => setViewMode('items')}
              className={`flex-1 sm:flex-none px-6 py-2 rounded-lg font-semibold transition-all ${
                viewMode === 'items'
                  ? 'bg-blue-500 text-white shadow-md'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              🍽️ Items ({Object.keys(itemSummary).length})
            </button>
          </div>

          {/* Orders View */}
          {viewMode === 'orders' && (
            <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gradient-to-r from-gray-100 to-gray-200 text-gray-800">
                    <tr>
                      <th className="border-r border-gray-300 p-3 text-left">Order</th>
                      <th className="border-r border-gray-300 p-3 text-left hidden sm:table-cell">Table</th>
                      <th className="border-r border-gray-300 p-3 text-left">Date & Time</th>
                      <th className="border-r border-gray-300 p-3 text-left hidden lg:table-cell">Items</th>
                      <th className="border-r border-gray-300 p-3 text-right">Total</th>
                      <th className="border-r border-gray-300 p-3 text-left hidden md:table-cell">Status</th>
                      <th className="border-r border-gray-300 p-3 text-left hidden md:table-cell">Payment</th>
                      <th className="p-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.length === 0 ? (
                      <tr>
                        <td colSpan="8" className="p-12 text-center text-gray-500">
                          <div className="text-5xl mb-3">📭</div>
                          <div className="text-lg font-semibold">No orders found</div>
                          <div className="text-sm">Try adjusting your date range</div>
                        </td>
                      </tr>
                    ) : (
                      orders.map((order) => (
                        <>
                          <tr key={order._id} className="border-b border-gray-200 hover:bg-gray-50 transition-colors">
                            <td className="border-r border-gray-200 p-3">
                              <div className="font-bold text-blue-600">#{order.orderNumber}</div>
                              <div className="text-xs text-gray-500 sm:hidden">Table {order.tableNumber}</div>
                            </td>
                            <td className="border-r border-gray-200 p-3 hidden sm:table-cell">
                              <span className="font-semibold">{order.tableNumber}</span>
                            </td>
                            <td className="border-r border-gray-200 p-3">
                              <div className="text-xs">{format(parseISO(order.createdAt), 'dd-MM-yyyy')}</div>
                              <div className="text-xs text-gray-500">{format(parseISO(order.createdAt), 'HH:mm')}</div>
                            </td>
                            <td className="border-r border-gray-200 p-3 hidden lg:table-cell">
                              <div className="max-w-xs truncate text-xs">
                                {order.items
                                  .map(
                                    (item) =>
                                      `${menuItemsCache[item.menuItem]?.name || item.name} (${item.quantity})`
                                  )
                                  .join(', ')}
                              </div>
                            </td>
                            <td className="border-r border-gray-200 p-3 text-right">
                              <div className="font-bold text-green-600">₹{order.total.toFixed(2)}</div>
                              <div className="text-xs text-gray-500">
                                {order.discount > 0 && <span className="text-red-500">-₹{order.discount}</span>}
                              </div>
                            </td>
                            <td className="border-r border-gray-200 p-3 hidden md:table-cell">
                              <span className={`px-2 py-1 rounded text-xs font-semibold border ${getStatusColor(order.status)}`}>
                                {order.status}
                              </span>
                            </td>
                            <td className="border-r border-gray-200 p-3 hidden md:table-cell">
                              <div className="text-xs">
                                <div className="font-semibold">{order.paymentMode || 'N/A'}</div>
                                {order.paymentMode === 'split' && (
                                  <div className="text-gray-500 mt-1">
                                    💵 ₹{order.cashAmount} | 💳 ₹{order.onlineAmount}
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="p-3 text-center">
                              <button
                                onClick={() => setExpandedOrder(expandedOrder === order._id ? null : order._id)}
                                className="px-3 py-1 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-all text-xs font-semibold"
                              >
                                {expandedOrder === order._id ? '▲' : '▼'} Details
                              </button>
                            </td>
                          </tr>
                          
                          {/* Expanded Order Details */}
                          {expandedOrder === order._id && (
                            <tr>
                              <td colSpan="8" className="p-0 bg-gray-50">
                                <div className="p-4 border-t border-gray-200">
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {/* Order Items */}
                                    <div>
                                      <h4 className="font-bold text-gray-800 mb-2">📋 Order Items:</h4>
                                      <div className="bg-white rounded-lg border border-gray-200 p-3 space-y-2">
                                        {order.items.map((item, idx) => (
                                          <div key={idx} className="flex justify-between items-center text-sm border-b border-gray-100 pb-2 last:border-0">
                                            <div>
                                              <div className="font-semibold">{menuItemsCache[item.menuItem]?.name || item.name}</div>
                                              {item.specialInstructions && (
                                                <div className="text-xs text-gray-500 italic">{item.specialInstructions}</div>
                                              )}
                                            </div>
                                            <div className="text-right">
                                              <div className="font-semibold">₹{item.subtotal.toFixed(2)}</div>
                                              <div className="text-xs text-gray-500">Qty: {item.quantity} × ₹{item.price}</div>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>

                                    {/* Order Summary */}
                                    <div>
                                      <h4 className="font-bold text-gray-800 mb-2">💰 Order Summary:</h4>
                                      <div className="bg-white rounded-lg border border-gray-200 p-3 space-y-2 text-sm">
                                        <div className="flex justify-between">
                                          <span>Subtotal:</span>
                                          <span className="font-semibold">₹{order.subtotal.toFixed(2)}</span>
                                        </div>
                                        {order.acCharge > 0 && (
                                          <div className="flex justify-between text-orange-600">
                                            <span>AC Charge (20%):</span>
                                            <span className="font-semibold">₹{order.acCharge.toFixed(2)}</span>
                                          </div>
                                        )}
                                        {order.discount > 0 && (
                                          <div className="flex justify-between text-red-600">
                                            <span>Discount ({order.discount}%):</span>
                                            <span className="font-semibold">-₹{((order.subtotal + (order.acCharge || 0)) * order.discount / 100).toFixed(2)}</span>
                                          </div>
                                        )}
                                        <div className="flex justify-between">
                                          <span>Tax:</span>
                                          <span className="font-semibold">₹{order.tax.toFixed(2)}</span>
                                        </div>
                                        <div className="flex justify-between text-lg font-bold text-green-600 pt-2 border-t border-gray-200">
                                          <span>Total:</span>
                                          <span>₹{order.total.toFixed(2)}</span>
                                        </div>
                                      </div>

                                      {/* Additional Info */}
                                      <div className="mt-3 bg-blue-50 rounded-lg border border-blue-200 p-3 text-xs space-y-1">
                                        <div><span className="font-semibold">Status:</span> {order.status}</div>
                                        <div><span className="font-semibold">Payment:</span> {order.paymentMode || 'N/A'}</div>
                                        {order.comments && (
                                          <div><span className="font-semibold">Comments:</span> {order.comments}</div>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Items Summary View */}
          {viewMode === 'items' && (
            <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gradient-to-r from-gray-100 to-gray-200 text-gray-800">
                    <tr>
                      <th className="border-r border-gray-300 p-3 text-left">#</th>
                      <th className="border-r border-gray-300 p-3 text-left">Item Name</th>
                      <th className="border-r border-gray-300 p-3 text-center">Quantity Sold</th>
                      <th className="border-r border-gray-300 p-3 text-right">Total Amount</th>
                      <th className="p-3 text-right">Avg Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.keys(itemSummary).length === 0 ? (
                      <tr>
                        <td colSpan="5" className="p-12 text-center text-gray-500">
                          <div className="text-5xl mb-3">🍽️</div>
                          <div className="text-lg font-semibold">No items sold</div>
                          <div className="text-sm">No data for selected date range</div>
                        </td>
                      </tr>
                    ) : (
                      Object.entries(itemSummary)
                        .sort((a, b) => b[1].total - a[1].total) // Sort by revenue
                        .map(([name, data], idx) => (
                          <tr key={name} className="border-b border-gray-200 hover:bg-gray-50 transition-colors">
                            <td className="border-r border-gray-200 p-3 text-gray-500">{idx + 1}</td>
                            <td className="border-r border-gray-200 p-3">
                              <div className="font-semibold text-gray-800">{name}</div>
                            </td>
                            <td className="border-r border-gray-200 p-3 text-center">
                              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full font-semibold">
                                {data.quantity}
                              </span>
                            </td>
                            <td className="border-r border-gray-200 p-3 text-right">
                              <span className="font-bold text-green-600 text-base">₹{data.total.toFixed(2)}</span>
                            </td>
                            <td className="p-3 text-right text-gray-600">
                              ₹{(data.total / data.quantity).toFixed(2)}
                            </td>
                          </tr>
                        ))
                    )}
                  </tbody>
                  {Object.keys(itemSummary).length > 0 && (
                    <tfoot className="bg-gradient-to-r from-gray-100 to-gray-200 font-bold">
                      <tr>
                        <td colSpan="2" className="p-3 text-right">TOTAL:</td>
                        <td className="border-l border-gray-300 p-3 text-center">
                          {Object.values(itemSummary).reduce((sum, item) => sum + item.quantity, 0)}
                        </td>
                        <td className="border-l border-gray-300 p-3 text-right text-green-600">
                          ₹{Object.values(itemSummary).reduce((sum, item) => sum + item.total, 0).toFixed(2)}
                        </td>
                        <td className="border-l border-gray-300 p-3"></td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Print Styles */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .print-area, .print-area * {
            visibility: visible;
          }
          .print-area {
            position: absolute;
            left: 0;
            top: 0;
          }
        }
      `}</style>
    </div>
  );
}