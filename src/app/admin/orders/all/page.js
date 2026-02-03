'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAdmin } from '@/context/AdminContext'
import AdminNavbar from '@/components/admin/AdminNavbar'
import AdminSidebar from '@/components/admin/AdminSidebar'
import toast from 'react-hot-toast'

export default function AllOrdersPage() {
  const router = useRouter()
  const { isAuthenticated } = useAdmin()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [filterStatus, setFilterStatus] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    pages: 1
  })

  // Fetch orders from API
  const fetchOrders = async (page = 1) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/orders?page=${page}&limit=50`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch orders')
      }

      const data = await response.json()
      
      if (data.success) {
        setOrders(data.data.orders)
        setPagination(data.data.pagination)
      } else {
        throw new Error(data.message || 'Failed to fetch orders')
      }
    } catch (error) {
      console.error('Error fetching orders:', error)
      toast.error('Failed to load orders')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  // Calculate status counts
  const statusCounts = {
    all: orders.length,
    pending: orders.filter(o => o.status === 'pending').length,
    confirmed: orders.filter(o => o.status === 'confirmed').length,
    preparing: orders.filter(o => o.status === 'preparing').length,
    ready: orders.filter(o => o.status === 'ready').length,
    served: orders.filter(o => o.status === 'served').length,
    completed: orders.filter(o => o.status === 'completed').length,
    cancelled: orders.filter(o => o.status === 'cancelled').length,
  }

  // Filter orders
  const filteredOrders = orders.filter(order => {
    const matchesStatus = filterStatus === 'all' || order.status === filterStatus
    const matchesSearch = 
      order.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (order.tableNumber && order.tableNumber.toString().includes(searchQuery)) ||
      (order.customer?.name && order.customer.name.toLowerCase().includes(searchQuery.toLowerCase()))
    return matchesStatus && matchesSearch
  })

  const handleStatusUpdate = async (orderId, newStatus) => {
    try {
      const response = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      })

      if (!response.ok) {
        throw new Error('Failed to update order status')
      }

      const data = await response.json()
      
      if (data.success) {
        // Update local state
        setOrders(orders.map(order => 
          order._id === orderId ? { ...order, status: newStatus } : order
        ))
        // Update selected order if it's open
        if (selectedOrder && selectedOrder._id === orderId) {
          setSelectedOrder({ ...selectedOrder, status: newStatus })
        }
        toast.success(`Order status updated to ${newStatus}`)
      } else {
        throw new Error(data.message || 'Failed to update status')
      }
    } catch (error) {
      console.error('Error updating status:', error)
      toast.error('Failed to update order status')
    }
  }

  const handleViewDetails = (order) => {
    setSelectedOrder(order)
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setTimeout(() => setSelectedOrder(null), 300)
  }

  const getStatusIcon = (status) => {
    const icons = {
      pending: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      confirmed: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      preparing: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
        </svg>
      ),
      ready: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
      ),
      served: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      ),
      completed: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      cancelled: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      )
    }
    return icons[status] || icons.pending
  }

  const getStatusConfig = (status) => {
    const configs = {
      pending: { label: 'Pending', bgColor: 'bg-yellow-100', textColor: 'text-yellow-700', iconColor: 'text-yellow-700' },
      confirmed: { label: 'Confirmed', bgColor: 'bg-blue-100', textColor: 'text-blue-700', iconColor: 'text-blue-700' },
      preparing: { label: 'Cooking', bgColor: 'bg-orange-100', textColor: 'text-orange-700', iconColor: 'text-orange-700' },
      ready: { label: 'Ready', bgColor: 'bg-purple-100', textColor: 'text-purple-700', iconColor: 'text-purple-700' },
      served: { label: 'Served', bgColor: 'bg-green-100', textColor: 'text-green-700', iconColor: 'text-green-700' },
      completed: { label: 'Completed', bgColor: 'bg-gray-100', textColor: 'text-gray-700', iconColor: 'text-gray-700' },
      cancelled: { label: 'Cancelled', bgColor: 'bg-red-100', textColor: 'text-red-700', iconColor: 'text-red-700' }
    }
    return configs[status] || configs.pending
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
  }

  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString('en-IN', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true
    })
  }

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading orders...</p>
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
              <div className="flex items-center space-x-3 mb-6">
                <button
                  onClick={() => router.back()}
                  className="w-10 h-10 rounded-lg bg-white border-2 border-gray-200 flex items-center justify-center hover:border-primary-300 transition-all"
                >
                  <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">All Orders</h1>
                  <p className="text-gray-600 mt-1">
                    {pagination.total} total orders • {statusCounts.pending} pending
                  </p>
                </div>
              </div>

              {/* Search Bar */}
              <div className="mb-6">
                <div className="relative">
                  <svg className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 transform -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <input
                    type="text"
                    placeholder="Search by order number, table, or customer..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full px-4 py-3 pl-12 bg-white border-2 border-gray-200 rounded-xl focus:border-primary-300 focus:outline-none transition-all"
                  />
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="flex overflow-x-auto space-x-2 pb-2 scrollbar-hide">
                <button
                  onClick={() => setFilterStatus('all')}
                  className={`flex-shrink-0 px-4 py-2.5 rounded-lg font-medium transition-all text-sm ${
                    filterStatus === 'all'
                      ? 'bg-orange-500 text-white shadow-md'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                  }`}
                >
                  All ({statusCounts.all})
                </button>
                <button
                  onClick={() => setFilterStatus('pending')}
                  className={`flex-shrink-0 px-4 py-2.5 rounded-lg font-medium transition-all text-sm flex items-center space-x-2 ${
                    filterStatus === 'pending'
                      ? 'bg-yellow-500 text-white shadow-md'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Pending ({statusCounts.pending})</span>
                </button>
                <button
                  onClick={() => setFilterStatus('confirmed')}
                  className={`flex-shrink-0 px-4 py-2.5 rounded-lg font-medium transition-all text-sm flex items-center space-x-2 ${
                    filterStatus === 'confirmed'
                      ? 'bg-blue-500 text-white shadow-md'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Confirmed ({statusCounts.confirmed})</span>
                </button>
                <button
                  onClick={() => setFilterStatus('preparing')}
                  className={`flex-shrink-0 px-4 py-2.5 rounded-lg font-medium transition-all text-sm flex items-center space-x-2 ${
                    filterStatus === 'preparing'
                      ? 'bg-orange-500 text-white shadow-md'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
                  </svg>
                  <span>Cooking ({statusCounts.preparing})</span>
                </button>
                <button
                  onClick={() => setFilterStatus('ready')}
                  className={`flex-shrink-0 px-4 py-2.5 rounded-lg font-medium transition-all text-sm flex items-center space-x-2 ${
                    filterStatus === 'ready'
                      ? 'bg-purple-500 text-white shadow-md'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                  <span>Ready ({statusCounts.ready})</span>
                </button>
                <button
                  onClick={() => setFilterStatus('served')}
                  className={`flex-shrink-0 px-4 py-2.5 rounded-lg font-medium transition-all text-sm flex items-center space-x-2 ${
                    filterStatus === 'served'
                      ? 'bg-green-500 text-white shadow-md'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Served ({statusCounts.served})</span>
                </button>
                <button
                  onClick={() => setFilterStatus('completed')}
                  className={`flex-shrink-0 px-4 py-2.5 rounded-lg font-medium transition-all text-sm flex items-center space-x-2 ${
                    filterStatus === 'completed'
                      ? 'bg-gray-500 text-white shadow-md'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Completed ({statusCounts.completed})</span>
                </button>
                <button
                  onClick={() => setFilterStatus('cancelled')}
                  className={`flex-shrink-0 px-4 py-2.5 rounded-lg font-medium transition-all text-sm flex items-center space-x-2 ${
                    filterStatus === 'cancelled'
                      ? 'bg-red-500 text-white shadow-md'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  <span>Cancelled ({statusCounts.cancelled})</span>
                </button>
              </div>
            </div>

            {/* Orders Table */}
            {filteredOrders.length > 0 ? (
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden border-2 border-gray-200">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b-2 border-gray-200">
                      <tr>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Order Details
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Table
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Customer
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Items
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Amount
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Time
                        </th>
                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {filteredOrders.map((order) => {
                        const statusConfig = getStatusConfig(order.status)
                        return (
                          <tr 
                            key={order._id} 
                            className="hover:bg-gray-50 transition-colors cursor-pointer"
                            onClick={() => handleViewDetails(order)}
                          >
                            <td className="px-6 py-4">
                              <div>
                                <p className="font-semibold text-gray-900">{order.orderNumber}</p>
                                <p className="text-sm text-gray-500">
                                  {formatDate(order.createdAt)}
                                </p>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center space-x-2">
                                <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
                                  <svg className="w-4 h-4 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
                                  </svg>
                                </div>
                                <span className="font-semibold text-gray-900">
                                  {order.tableNumber ? `#${order.tableNumber}` : 'N/A'}
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <p className="text-sm text-gray-900 font-medium">
                                {order.customer?.name || 'Guest'}
                              </p>
                              {order.customer?.phone && order.customer.phone !== 'N/A' && (
                                <p className="text-xs text-gray-500">{order.customer.phone}</p>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              <p className="text-gray-900 font-medium">{order.items.length} items</p>
                            </td>
                            <td className="px-6 py-4">
                              <p className="text-lg font-bold text-gray-900">₹{order.total.toFixed(0)}</p>
                              {order.paymentStatus && (
                                <p className="text-xs text-gray-500 capitalize">{order.paymentStatus}</p>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              <div className={`inline-flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-semibold ${statusConfig.bgColor} ${statusConfig.textColor}`}>
                                <span className={statusConfig.iconColor}>
                                  {getStatusIcon(order.status)}
                                </span>
                                <span>{statusConfig.label}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <p className="text-sm text-gray-600">
                                {formatTime(order.createdAt)}
                              </p>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleViewDetails(order)
                                }}
                                className="px-4 py-2 bg-primary-500 text-white rounded-lg text-sm font-medium hover:bg-primary-600 transition-all"
                              >
                                View Details
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {pagination.pages > 1 && (
                  <div className="px-6 py-4 border-t-2 border-gray-200 flex items-center justify-between">
                    <p className="text-sm text-gray-600">
                      Showing page {pagination.page} of {pagination.pages} ({pagination.total} total orders)
                    </p>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => fetchOrders(pagination.page - 1)}
                        disabled={pagination.page === 1}
                        className="px-4 py-2 bg-white border-2 border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => fetchOrders(pagination.page + 1)}
                        disabled={pagination.page === pagination.pages}
                        className="px-4 py-2 bg-white border-2 border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-2xl p-16 text-center shadow-sm border-2 border-gray-200">
                <div className="w-24 h-24 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">
                  No Orders Found
                </h3>
                <p className="text-gray-600 mb-6">
                  {searchQuery ? 'No orders match your search criteria' : 'No orders in this category yet'}
                </p>
                <button
                  onClick={() => {
                    setFilterStatus('all')
                    setSearchQuery('')
                  }}
                  className="px-6 py-3 bg-primary-500 text-white rounded-lg font-semibold hover:bg-primary-600 transition-all"
                >
                  View All Orders
                </button>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Order Detail Modal */}
      {isModalOpen && selectedOrder && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
          onClick={closeModal}
        >
          <div 
            className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-primary-500 to-primary-600 px-6 py-5 flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">{selectedOrder.orderNumber}</h2>
                  <p className="text-primary-100 text-sm">Order Details</p>
                </div>
              </div>
              <button
                onClick={closeModal}
                className="w-10 h-10 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg flex items-center justify-center transition-all"
              >
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Body */}
            <div className="overflow-y-auto max-h-[calc(90vh-200px)]">
              <div className="p-6 space-y-6">
                {/* Order Info Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-gray-50 rounded-xl p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
                      </svg>
                      <p className="text-xs font-semibold text-gray-500 uppercase">Table</p>
                    </div>
                    <p className="text-2xl font-bold text-gray-900">
                      {selectedOrder.tableNumber ? `#${selectedOrder.tableNumber}` : 'N/A'}
                    </p>
                    {selectedOrder.table?.location && (
                      <p className="text-xs text-gray-500 capitalize mt-1">{selectedOrder.table.location}</p>
                    )}
                  </div>

                  <div className="bg-gray-50 rounded-xl p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <p className="text-xs font-semibold text-gray-500 uppercase">Customer</p>
                    </div>
                    <p className="text-lg font-bold text-gray-900">{selectedOrder.customer?.name || 'Guest'}</p>
                    {selectedOrder.customer?.phone && selectedOrder.customer.phone !== 'N/A' && (
                      <p className="text-xs text-gray-500 mt-1">{selectedOrder.customer.phone}</p>
                    )}
                  </div>

                  <div className="bg-gray-50 rounded-xl p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p className="text-xs font-semibold text-gray-500 uppercase">Order Type</p>
                    </div>
                    <p className="text-lg font-bold text-gray-900 capitalize">{selectedOrder.orderType}</p>
                  </div>

                  <div className="bg-gray-50 rounded-xl p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p className="text-xs font-semibold text-gray-500 uppercase">Payment</p>
                    </div>
                    <p className="text-lg font-bold text-gray-900 capitalize">{selectedOrder.paymentStatus}</p>
                  </div>
                </div>

                {/* Status */}
                <div className="bg-gray-50 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-semibold text-gray-600 uppercase">Current Status</p>
                    {(() => {
                      const statusConfig = getStatusConfig(selectedOrder.status)
                      return (
                        <div className={`inline-flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-semibold ${statusConfig.bgColor} ${statusConfig.textColor}`}>
                          <span className={statusConfig.iconColor}>
                            {getStatusIcon(selectedOrder.status)}
                          </span>
                          <span>{statusConfig.label}</span>
                        </div>
                      )
                    })()}
                  </div>
                  
                  {/* Status Update Buttons */}
                  {selectedOrder.status !== 'completed' && selectedOrder.status !== 'cancelled' && (
                    <div className="flex flex-wrap gap-2">
                      {selectedOrder.status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleStatusUpdate(selectedOrder._id, 'confirmed')}
                            className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 transition-all"
                          >
                            Confirm Order
                          </button>
                          <button
                            onClick={() => handleStatusUpdate(selectedOrder._id, 'cancelled')}
                            className="px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600 transition-all"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {selectedOrder.status === 'confirmed' && (
                        <button
                          onClick={() => handleStatusUpdate(selectedOrder._id, 'preparing')}
                          className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition-all"
                        >
                          Start Cooking
                        </button>
                      )}
                      {selectedOrder.status === 'preparing' && (
                        <button
                          onClick={() => handleStatusUpdate(selectedOrder._id, 'ready')}
                          className="px-4 py-2 bg-purple-500 text-white rounded-lg text-sm font-medium hover:bg-purple-600 transition-all"
                        >
                          Mark as Ready
                        </button>
                      )}
                      {selectedOrder.status === 'ready' && (
                        <button
                          onClick={() => handleStatusUpdate(selectedOrder._id, 'served')}
                          className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm font-medium hover:bg-green-600 transition-all"
                        >
                          Mark as Served
                        </button>
                      )}
                      {selectedOrder.status === 'served' && (
                        <button
                          onClick={() => handleStatusUpdate(selectedOrder._id, 'completed')}
                          className="px-4 py-2 bg-gray-500 text-white rounded-lg text-sm font-medium hover:bg-gray-600 transition-all"
                        >
                          Complete Order
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Order Items */}
                <div className="bg-white border-2 border-gray-200 rounded-xl overflow-hidden">
                  <div className="bg-gray-50 px-6 py-4 border-b-2 border-gray-200">
                    <h3 className="text-lg font-bold text-gray-900">Order Items ({selectedOrder.items.length})</h3>
                  </div>
                  <div className="divide-y divide-gray-200">
                    {selectedOrder.items.map((item, index) => (
                      <div key={item._id || index} className="px-6 py-4 hover:bg-gray-50 transition-colors">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                <span className="text-primary-600 font-bold">{item.quantity}x</span>
                              </div>
                              <div>
                                <p className="font-semibold text-gray-900">{item.name}</p>
                                {item.specialInstructions && (
                                  <p className="text-sm text-gray-500 mt-1">
                                    <span className="font-medium">Note:</span> {item.specialInstructions}
                                  </p>
                                )}
                                {item.customizations && item.customizations.length > 0 && (
                                  <p className="text-sm text-gray-500 mt-1">
                                    <span className="font-medium">Customizations:</span> {item.customizations.join(', ')}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="text-right ml-4">
                            <p className="text-lg font-bold text-gray-900">₹{item.subtotal.toFixed(0)}</p>
                            <p className="text-sm text-gray-500">₹{item.price} each</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Order Summary */}
                <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Order Summary</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between text-gray-700">
                      <span>Subtotal</span>
                      <span className="font-semibold">₹{selectedOrder.subtotal.toFixed(2)}</span>
                    </div>
                    {selectedOrder.tax > 0 && (
                      <div className="flex justify-between text-gray-700">
                        <span>Tax ({selectedOrder.taxPercent}%)</span>
                        <span className="font-semibold">₹{selectedOrder.tax.toFixed(2)}</span>
                      </div>
                    )}
                    {selectedOrder.serviceCharge > 0 && (
                      <div className="flex justify-between text-gray-700">
                        <span>Service Charge ({selectedOrder.serviceChargePercent}%)</span>
                        <span className="font-semibold">₹{selectedOrder.serviceCharge.toFixed(2)}</span>
                      </div>
                    )}
                    {selectedOrder.deliveryCharge > 0 && (
                      <div className="flex justify-between text-gray-700">
                        <span>Delivery Charge</span>
                        <span className="font-semibold">₹{selectedOrder.deliveryCharge.toFixed(2)}</span>
                      </div>
                    )}
                    {selectedOrder.discount > 0 && (
                      <div className="flex justify-between text-green-600">
                        <span>Discount</span>
                        <span className="font-semibold">-₹{selectedOrder.discount.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="border-t-2 border-gray-300 pt-3 mt-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xl font-bold text-gray-900">Total</span>
                        <span className="text-3xl font-bold text-primary-600">₹{selectedOrder.total.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Timestamps */}
                <div className="bg-gray-50 rounded-xl p-4">
                  <h3 className="text-sm font-bold text-gray-600 uppercase mb-3">Timeline</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Created:</span>
                      <span className="font-medium text-gray-900">{formatDateTime(selectedOrder.createdAt)}</span>
                    </div>
                    {selectedOrder.confirmedAt && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Confirmed:</span>
                        <span className="font-medium text-gray-900">{formatDateTime(selectedOrder.confirmedAt)}</span>
                      </div>
                    )}
                    {selectedOrder.preparingAt && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Started Cooking:</span>
                        <span className="font-medium text-gray-900">{formatDateTime(selectedOrder.preparingAt)}</span>
                      </div>
                    )}
                    {selectedOrder.readyAt && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Ready:</span>
                        <span className="font-medium text-gray-900">{formatDateTime(selectedOrder.readyAt)}</span>
                      </div>
                    )}
                    {selectedOrder.servedAt && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Served:</span>
                        <span className="font-medium text-gray-900">{formatDateTime(selectedOrder.servedAt)}</span>
                      </div>
                    )}
                    {selectedOrder.completedAt && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Completed:</span>
                        <span className="font-medium text-gray-900">{formatDateTime(selectedOrder.completedAt)}</span>
                      </div>
                    )}
                    {selectedOrder.cancelledAt && (
                      <div className="flex justify-between">
                        <span className="text-red-600">Cancelled:</span>
                        <span className="font-medium text-red-900">{formatDateTime(selectedOrder.cancelledAt)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Additional Notes */}
                {(selectedOrder.notes || selectedOrder.cancellationReason) && (
                  <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-4">
                    <div className="flex items-start space-x-3">
                      <svg className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <div>
                        <p className="font-semibold text-yellow-900">
                          {selectedOrder.cancellationReason ? 'Cancellation Reason' : 'Additional Notes'}
                        </p>
                        <p className="text-yellow-800 mt-1">
                          {selectedOrder.cancellationReason || selectedOrder.notes}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-gray-50 px-6 py-4 border-t-2 border-gray-200 flex justify-end space-x-3">
              <button
                onClick={closeModal}
                className="px-6 py-2.5 bg-white border-2 border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-all"
              >
                Close
              </button>
              {selectedOrder.status !== 'cancelled' && selectedOrder.status !== 'completed' && (
                <button
                  onClick={() => {
                    // Handle print or other action
                    toast.success('Print functionality coming soon!')
                  }}
                  className="px-6 py-2.5 bg-primary-500 text-white rounded-lg font-semibold hover:bg-primary-600 transition-all flex items-center space-x-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  <span>Print KOT</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  )
}