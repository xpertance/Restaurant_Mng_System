'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAdmin } from '@/context/AdminContext'
import AdminNavbar from '@/components/admin/AdminNavbar'
import AdminSidebar from '@/components/admin/AdminSidebar'
import toast from 'react-hot-toast'

export default function SalesReportsPage() {
  const router = useRouter()
  const { isAuthenticated } = useAdmin()
  const [loading, setLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [dateFilter, setDateFilter] = useState('today')
  const [customStartDate, setCustomStartDate] = useState('')
  const [customEndDate, setCustomEndDate] = useState('')
  const [salesData, setSalesData] = useState([])
  const [selectedReport, setSelectedReport] = useState(null)

  // Fetch reports based on filter
  useEffect(() => {
    // if (!isAuthenticated) {
    //   router.push('/admin/login')
    //   return
    // }
    fetchReports()
  }, [dateFilter, customStartDate, customEndDate]) // Re-fetch when filters change

  const fetchReports = async () => {
    try {
      setLoading(true)

      let start = new Date()
      let end = new Date()

      // Calculate date range
      if (dateFilter === 'today') {
        start.setHours(0, 0, 0, 0)
        end.setHours(23, 59, 59, 999)
      } else if (dateFilter === 'yesterday') {
        start.setDate(start.getDate() - 1)
        start.setHours(0, 0, 0, 0)
        end.setDate(end.getDate() - 1)
        end.setHours(23, 59, 59, 999)
      } else if (dateFilter === 'week') {
        start.setDate(start.getDate() - 7)
        start.setHours(0, 0, 0, 0)
      } else if (dateFilter === 'month') {
        start.setDate(1) // 1st of current month
        start.setHours(0, 0, 0, 0)
      } else if (dateFilter === 'custom') {
        if (!customStartDate || !customEndDate) {
          setLoading(false)
          return // Don't fetch if dates are missing
        }
        start = new Date(customStartDate)
        start.setHours(0, 0, 0, 0)
        end = new Date(customEndDate)
        end.setHours(23, 59, 59, 999)
      }

      const queryParams = new URLSearchParams({
        startDate: start.toISOString(),
        endDate: end.toISOString(),
        limit: '1000' // Get all records for accurate reporting
      })

      const res = await fetch(`/api/bills?${queryParams}`)
      const data = await res.json()

      if (data.success) {
        setSalesData(data.data.bills)
      } else {
        toast.error('Failed to load reports')
      }
    } catch (error) {
      console.error('Error fetching reports:', error)
      toast.error('Error loading reports')
    } finally {
      setLoading(false)
    }
  }

  // Calculate totals
  const totalRevenue = salesData.reduce((sum, sale) => sum + (sale.total || 0), 0)
  const totalOrders = salesData.length
  const totalCash = salesData.reduce((sum, sale) => sum + (sale.cashAmount || 0), 0)
  const totalOnline = salesData.reduce((sum, sale) => sum + (sale.onlineAmount || 0), 0)
  const totalDiscount = salesData.reduce((sum, sale) => sum + (sale.discountAmount || 0), 0)
  const totalACRevenue = salesData.reduce((sum, sale) => sum + (sale.acCharge || 0), 0)
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0

  // Payment mode breakdown
  const cashOrders = salesData.filter(s => s.paymentMode === 'cash').length
  const onlineOrders = salesData.filter(s => s.paymentMode === 'online' || s.paymentMode === 'card' || s.paymentMode === 'upi').length
  const splitOrders = salesData.filter(s => s.paymentMode === 'split').length

  // Identify missing 'servedBy'
  const getWaiterName = (sale) => {
    // Try to get from first order's servedBy
    if (sale.orders && sale.orders.length > 0 && sale.orders[0].servedBy) {
      // If populated properly, servedBy would be an object with name. 
      // If simple string, return it.
      return sale.orders[0].servedBy.name || 'Unknown'
    }
    // Fallback to CreatedBy
    if (sale.createdBy) {
      return sale.createdBy.name || 'Admin'
    }
    return 'Staff'
  }

  // Waiter performance
  const waiterStats = salesData.reduce((acc, sale) => {
    const waiterName = getWaiterName(sale)

    if (!acc[waiterName]) {
      acc[waiterName] = { orders: 0, revenue: 0 }
    }
    acc[waiterName].orders += 1
    acc[waiterName].revenue += (sale.total || 0)
    return acc
  }, {})

  // Top selling items calculation
  const itemStats = {}
  salesData.forEach(sale => {
    if (sale.items && Array.isArray(sale.items)) {
      sale.items.forEach(item => {
        if (!itemStats[item.name]) {
          itemStats[item.name] = {
            name: item.name,
            orders: 0,
            revenue: 0,
            icon: '🍽️' // Default icon
          }
        }
        itemStats[item.name].orders += (item.quantity || 0)
        itemStats[item.name].revenue += ((item.price * item.quantity) || 0)
      })
    }
  })

  // Convert to array and sort
  const topItems = Object.values(itemStats)
    .sort((a, b) => b.orders - a.orders)
    .slice(0, 5) // Top 5 items

  const handleExportReport = () => {
    // Simple CSV export
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Bill No,Date,Table,Total,Payment Mode\r\n";

    salesData.forEach(sale => {
      const row = `${sale.billNumber},${new Date(sale.date).toLocaleString()},${sale.tableNumber},${sale.total},${sale.paymentMode}`;
      csvContent += row + "\r\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `sales_report_${dateFilter}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success('Report exported successfully!')
  }

  const handlePrintReport = () => {
    window.print()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading reports...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <AdminSidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />

      <div className={`flex-1 flex flex-col transition-all duration-300 ${sidebarOpen ? 'lg:ml-64' : 'lg:ml-20'}`}>
        <AdminNavbar toggleSidebar={() => setSidebarOpen(!sidebarOpen)} />

        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-7xl mx-auto">
            {/* Header */}
            <div className="mb-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => router.back()}
                    className="w-10 h-10 rounded-xl bg-white border border-gray-200 flex items-center justify-center hover:border-primary-300 transition-all no-print"
                  >
                    <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <div>
                    <h1 className="font-display text-3xl font-bold text-gray-900 flex items-center">
                      <span className="mr-3">📊</span>
                      Sales Reports & Analytics
                    </h1>
                    <p className="text-gray-600 mt-1">
                      {dateFilter === 'custom'
                        ? `From ${new Date(customStartDate).toLocaleDateString()} to ${new Date(customEndDate).toLocaleDateString()}`
                        : dateFilter.charAt(0).toUpperCase() + dateFilter.slice(1) + ' Sales'}
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 no-print">
                  <button
                    onClick={handlePrintReport}
                    className="px-4 py-2 bg-white border-2 border-gray-200 text-gray-700 rounded-xl font-semibold hover:border-primary-300 transition-all flex items-center space-x-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                    </svg>
                    <span>Print</span>
                  </button>
                  <button
                    onClick={handleExportReport}
                    className="px-4 py-2 bg-gradient-to-r from-primary-500 to-orange-500 text-white rounded-xl font-semibold hover:from-primary-600 hover:to-orange-600 transition-all shadow-lg flex items-center space-x-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              {/* Date Filter */}
              <div className="bg-white rounded-2xl border-2 border-gray-200 p-4 shadow-sm mb-6 no-print">
                <div className="flex flex-wrap items-center gap-3">
                  <p className="font-semibold text-gray-700">📅 Period:</p>
                  <button onClick={() => setDateFilter('today')} className={`px-4 py-2 rounded-xl font-medium transition-all ${dateFilter === 'today' ? 'bg-primary-500 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Today</button>
                  <button onClick={() => setDateFilter('yesterday')} className={`px-4 py-2 rounded-xl font-medium transition-all ${dateFilter === 'yesterday' ? 'bg-primary-500 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Yesterday</button>
                  <button onClick={() => setDateFilter('week')} className={`px-4 py-2 rounded-xl font-medium transition-all ${dateFilter === 'week' ? 'bg-primary-500 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>This Week</button>
                  <button onClick={() => setDateFilter('month')} className={`px-4 py-2 rounded-xl font-medium transition-all ${dateFilter === 'month' ? 'bg-primary-500 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>This Month</button>
                  <button onClick={() => setDateFilter('custom')} className={`px-4 py-2 rounded-xl font-medium transition-all ${dateFilter === 'custom' ? 'bg-primary-500 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Custom</button>

                  {dateFilter === 'custom' && (
                    <div className="flex items-center gap-2 ml-4">
                      <input type="date" value={customStartDate} onChange={(e) => setCustomStartDate(e.target.value)} className="px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-primary-300" />
                      <span className="text-gray-600">to</span>
                      <input type="date" value={customEndDate} onChange={(e) => setCustomEndDate(e.target.value)} className="px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-primary-300" />
                    </div>
                  )}
                </div>
              </div>

              {/* Key Metrics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-5 border-2 border-green-200 shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-green-700">Total Revenue</p>
                    <span className="text-2xl">💰</span>
                  </div>
                  <p className="text-3xl font-bold text-green-600">₹{totalRevenue.toLocaleString()}</p>
                </div>

                <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-2xl p-5 border-2 border-blue-200 shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-blue-700">Total Orders</p>
                    <span className="text-2xl">🧾</span>
                  </div>
                  <p className="text-3xl font-bold text-blue-600">{totalOrders}</p>
                  <p className="text-xs text-blue-600 mt-1">Avg: ₹{avgOrderValue.toFixed(0)}/order</p>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-5 border-2 border-purple-200 shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-purple-700">Cash Collection</p>
                    <span className="text-2xl">💵</span>
                  </div>
                  <p className="text-3xl font-bold text-purple-600">₹{totalCash.toLocaleString()}</p>
                  <p className="text-xs text-purple-600 mt-1">{cashOrders} orders</p>
                </div>

                <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl p-5 border-2 border-orange-200 shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-orange-700">Online Collection</p>
                    <span className="text-2xl">💳</span>
                  </div>
                  <p className="text-3xl font-bold text-orange-600">₹{totalOnline.toLocaleString()}</p>
                  <p className="text-xs text-orange-600 mt-1">{onlineOrders} orders</p>
                </div>
              </div>

              {/* Additional Metrics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-2xl p-4 border-2 border-gray-200 shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-gray-600">AC Revenue</p>
                    <span className="text-xl">❄️</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-900">₹{totalACRevenue.toLocaleString()}</p>
                </div>

                <div className="bg-white rounded-2xl p-4 border-2 border-gray-200 shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-gray-600">Discounts Given</p>
                    <span className="text-xl">🎁</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-900">₹{totalDiscount.toLocaleString()}</p>
                </div>

                <div className="bg-white rounded-2xl p-4 border-2 border-gray-200 shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-gray-600">Split Payments</p>
                    <span className="text-xl">💰</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{splitOrders}</p>
                </div>

                <div className="bg-white rounded-2xl p-4 border-2 border-gray-200 shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-gray-600">Avg Order Value</p>
                    <span className="text-xl">📈</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-900">₹{avgOrderValue.toFixed(0)}</p>
                </div>
              </div>
            </div>

            {/* Payment Mode Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              <div className="bg-white rounded-2xl border-2 border-gray-200 p-6 shadow-sm">
                <h2 className="font-bold text-xl text-gray-900 mb-4 flex items-center">
                  <span className="mr-2">💳</span>
                  Payment Mode Breakdown
                </h2>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-green-50 rounded-xl border-2 border-green-200">
                    <div className="flex items-center space-x-3">
                      <span className="text-3xl">💵</span>
                      <div>
                        <p className="font-bold text-green-900">Cash</p>
                        <p className="text-sm text-green-700">{cashOrders} orders</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-green-600">₹{totalCash.toLocaleString()}</p>
                      <p className="text-xs text-green-600">{totalRevenue > 0 ? ((totalCash / totalRevenue) * 100).toFixed(1) : 0}%</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-blue-50 rounded-xl border-2 border-blue-200">
                    <div className="flex items-center space-x-3">
                      <span className="text-3xl">💳</span>
                      <div>
                        <p className="font-bold text-blue-900">Online (UPI/Card)</p>
                        <p className="text-sm text-blue-700">{onlineOrders} orders</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-blue-600">₹{totalOnline.toLocaleString()}</p>
                      <p className="text-xs text-blue-600">{totalRevenue > 0 ? ((totalOnline / totalRevenue) * 100).toFixed(1) : 0}%</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-purple-50 rounded-xl border-2 border-purple-200">
                    <div className="flex items-center space-x-3">
                      <span className="text-3xl">💰</span>
                      <div>
                        <p className="font-bold text-purple-900">Split Payment</p>
                        <p className="text-sm text-purple-700">{splitOrders} orders</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-purple-600">{splitOrders}</p>
                      <p className="text-xs text-purple-600">{totalOrders > 0 ? ((splitOrders / totalOrders) * 100).toFixed(1) : 0}%</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Waiter Performance */}
              <div className="bg-white rounded-2xl border-2 border-gray-200 p-6 shadow-sm">
                <h2 className="font-bold text-xl text-gray-900 mb-4 flex items-center">
                  <span className="mr-2">👨‍🍳</span>
                  Staff Performance (Bills Created)
                </h2>
                <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
                  {Object.entries(waiterStats).length > 0 ? (
                    Object.entries(waiterStats).map(([waiter, stats]) => (
                      <div key={waiter} className="p-4 bg-gradient-to-r from-orange-50 to-primary-50 rounded-xl border-2 border-orange-200">
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <p className="font-bold text-gray-900">{waiter}</p>
                            <p className="text-sm text-gray-600">{stats.orders} orders</p>
                          </div>
                          <div className="text-right">
                            <p className="text-xl font-bold text-primary-600">₹{stats.revenue.toLocaleString()}</p>
                            <p className="text-xs text-gray-500">Avg: ₹{stats.orders > 0 ? (stats.revenue / stats.orders).toFixed(0) : 0}</p>
                          </div>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-gradient-to-r from-primary-500 to-orange-500 h-2 rounded-full"
                            style={{ width: `${totalRevenue > 0 ? (stats.revenue / totalRevenue) * 100 : 0}%` }}
                          ></div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-500 text-center py-4">No staff data available</p>
                  )}
                </div>
              </div>
            </div>

            {/* Top Selling Items */}
            <div className="bg-white rounded-2xl border-2 border-gray-200 p-6 shadow-sm mb-6">
              <h2 className="font-bold text-xl text-gray-900 mb-4 flex items-center">
                <span className="mr-2">🏆</span>
                Top Selling Items
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                {topItems.length > 0 ? (
                  topItems.map((item, index) => (
                    <div key={item.name} className="p-4 bg-gradient-to-br from-yellow-50 to-orange-50 rounded-xl border-2 border-yellow-200 relative overflow-hidden">
                      <div className="absolute top-2 right-2 w-8 h-8 bg-yellow-400 text-yellow-900 rounded-full flex items-center justify-center font-bold text-sm">
                        #{index + 1}
                      </div>
                      <div className="text-4xl mb-2">{item.icon}</div>
                      <p className="font-bold text-gray-900 mb-1 truncate" title={item.name}>{item.name}</p>
                      <p className="text-sm text-gray-600 mb-2">{item.orders} orders</p>
                      <p className="text-lg font-bold text-primary-600">₹{item.revenue.toLocaleString()}</p>
                    </div>
                  ))
                ) : (
                  <div className="col-span-full text-center py-8 text-gray-500">
                    No items sold in this period
                  </div>
                )}
              </div>
            </div>

            {/* Detailed Sales Table */}
            <div className="bg-white rounded-2xl border-2 border-gray-200 p-6 shadow-sm">
              <h2 className="font-bold text-xl text-gray-900 mb-4 flex items-center">
                <span className="mr-2">📋</span>
                Detailed Sales Report
              </h2>
              <div className="overflow-x-auto">
                {salesData.length > 0 ? (
                  <table className="w-full">
                    <thead>
                      <tr className="border-b-2 border-gray-200">
                        <th className="text-left py-3 px-4 text-sm font-bold text-gray-700">Bill No</th>
                        <th className="text-left py-3 px-4 text-sm font-bold text-gray-700">Date & Time</th>
                        <th className="text-left py-3 px-4 text-sm font-bold text-gray-700">Table</th>
                        <th className="text-left py-3 px-4 text-sm font-bold text-gray-700">Customer</th>
                        <th className="text-center py-3 px-4 text-sm font-bold text-gray-700">Items</th>
                        <th className="text-right py-3 px-4 text-sm font-bold text-gray-700">Totals</th>
                        <th className="text-center py-3 px-4 text-sm font-bold text-gray-700">Payment</th>
                        <th className="text-left py-3 px-4 text-sm font-bold text-gray-700">Staff</th>
                        <th className="text-center py-3 px-4 text-sm font-bold text-gray-700">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {salesData.map((sale) => (
                        <tr key={sale._id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                          <td className="py-3 px-4 text-sm font-semibold text-gray-900">{sale.billNumber}</td>
                          <td className="py-3 px-4 text-sm text-gray-600">
                            {new Date(sale.date).toLocaleDateString()} <br />
                            <span className="text-xs">{new Date(sale.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-900 font-medium">{sale.tableNumber}</td>
                          <td className="py-3 px-4 text-sm text-gray-900">{sale.customerName}</td>
                          <td className="py-3 px-4 text-sm text-center text-gray-900">{sale.items.length}</td>
                          <td className="py-3 px-4 text-sm text-right">
                            <div className="font-bold text-primary-600">₹{sale.total}</div>
                            {sale.discount > 0 && <div className="text-xs text-green-600">Disc: ₹{sale.discountAmount}</div>}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${sale.paymentMode === 'cash' ? 'bg-green-100 text-green-700' :
                                (sale.paymentMode === 'online' || sale.paymentMode === 'card' || sale.paymentMode === 'upi') ? 'bg-blue-100 text-blue-700' :
                                  'bg-purple-100 text-purple-700'
                              }`}>
                              {sale.paymentMode === 'cash' ? '💵 Cash' :
                                (sale.paymentMode === 'online' || sale.paymentMode === 'card' || sale.paymentMode === 'upi') ? '💳 Online' :
                                  '💰 Split'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-900">{getWaiterName(sale)}</td>
                          <td className="py-3 px-4 text-center">
                            <button
                              onClick={() => setSelectedReport(sale)}
                              className="px-3 py-1 bg-primary-100 text-primary-700 rounded-lg text-xs font-semibold hover:bg-primary-200 transition-all"
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-gray-300 bg-gray-50">
                        <td colSpan="5" className="py-4 px-4 text-sm font-bold text-gray-900">TOTAL</td>
                        <td className="py-4 px-4 text-sm text-right font-bold text-primary-600">
                          ₹{totalRevenue.toLocaleString()}
                        </td>
                        <td colSpan="3"></td>
                      </tr>
                    </tfoot>
                  </table>
                ) : (
                  <div className="text-center py-10 text-gray-500">
                    <p className="text-xl">No sales records found for this period</p>
                    <p className="text-sm mt-2">Try changing the date filter or creating new bills.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Bill Detail Modal */}
      {selectedReport && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50" onClick={() => setSelectedReport(null)}>
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-slide-up" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-gray-900">
                🧾 Bill Details
              </h2>
              <button
                onClick={() => setSelectedReport(null)}
                className="w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-all"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6">
              {/* Bill Header */}
              <div className="text-center mb-6 pb-4 border-b-2 border-gray-200">
                <h3 className="text-2xl font-bold text-gray-900">🏨 Hotel Mayur</h3>
                <p className="text-sm text-gray-600 mt-1">Excellent Hotel & Restaurant</p>
                <p className="text-sm text-gray-600">Inventory & Billing System</p>
              </div>

              {/* Bill Info Grid */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-xs text-gray-600 mb-1">Bill Number</p>
                  <p className="font-bold text-gray-900">{selectedReport.billNumber}</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-xs text-gray-600 mb-1">Date & Time</p>
                  <p className="font-bold text-gray-900">{new Date(selectedReport.date).toLocaleString()}</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-xs text-gray-600 mb-1">Table Number</p>
                  <p className="font-bold text-gray-900">{selectedReport.tableNumber}</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-xs text-gray-600 mb-1">Customer</p>
                  <p className="font-bold text-gray-900">{selectedReport.customerName}</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-xs text-gray-600 mb-1">Staff</p>
                  <p className="font-bold text-gray-900">{getWaiterName(selectedReport)}</p>
                </div>
              </div>

              {/* Ordered Items List */}
              <div className="mb-6">
                <h4 className="font-bold text-gray-900 mb-3">Items Ordered</h4>
                <div className="bg-gray-50 rounded-xl p-3 max-h-40 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 text-left text-gray-500">
                        <th className="pb-2">Item</th>
                        <th className="pb-2 text-center">Qty</th>
                        <th className="pb-2 text-right">Price</th>
                        <th className="pb-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedReport.items.map((item, idx) => (
                        <tr key={idx} className="border-b border-gray-100 last:border-0">
                          <td className="py-2 text-gray-900">{item.name}</td>
                          <td className="py-2 text-center text-gray-600">{item.quantity}</td>
                          <td className="py-2 text-right text-gray-600">₹{item.price}</td>
                          <td className="py-2 text-right font-medium text-gray-900">₹{item.price * item.quantity}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Bill Breakdown */}
              <div className="mb-6 p-4 bg-gray-50 rounded-xl">
                <h4 className="font-bold text-gray-900 mb-3">Bill Breakdown</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal</span>
                    <span className="font-semibold text-gray-900">₹{selectedReport.subtotal}</span>
                  </div>
                  {selectedReport.acCharge > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">AC Charges</span>
                      <span className="font-semibold text-blue-600">₹{selectedReport.acCharge}</span>
                    </div>
                  )}
                  {selectedReport.discountAmount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Discount ({selectedReport.discount}%)</span>
                      <span className="font-semibold text-green-600">-₹{selectedReport.discountAmount}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-bold border-t-2 border-gray-200 pt-2 mt-2">
                    <span>Total Amount</span>
                    <span className="text-primary-600">₹{selectedReport.total}</span>
                  </div>
                </div>
              </div>

              {/* Payment Details */}
              <div className="mb-6 p-4 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl border-2 border-green-200">
                <h4 className="font-bold text-green-900 mb-3">Payment Details</h4>
                {selectedReport.paymentMode === 'split' ? (
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-green-700">💵 Cash Payment</span>
                      <span className="font-bold text-green-900">₹{selectedReport.cashAmount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-green-700">💳 Online Payment</span>
                      <span className="font-bold text-green-900">₹{selectedReport.onlineAmount}</span>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-between text-sm">
                    <span className="text-green-700">
                      {selectedReport.paymentMode === 'cash' ? '💵 Cash Payment' : '💳 Online Payment'}
                    </span>
                    <span className="font-bold text-green-900">₹{selectedReport.total}</span>
                  </div>
                )}
              </div>

              {/* Close Button */}
              <button
                onClick={() => setSelectedReport(null)}
                className="w-full px-6 py-3 bg-gradient-to-r from-primary-500 to-orange-500 text-white rounded-xl font-semibold hover:from-primary-600 hover:to-orange-600 transition-all shadow-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          main, main * {
            visibility: visible;
          }
          main {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          .no-print {
            display: none !important;
          }
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        @keyframes slide-up {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }
      `}</style>
    </div>
  )
}