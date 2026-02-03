// 'use client'

// import { useEffect, useState } from 'react'
// import { useRouter } from 'next/navigation'
// import { useCaptain } from '@/context/CaptainContext'
// import CaptainNavbar from '@/components/captain/CaptainNavbar'
// import StatsCard from '@/components/captain/StatsCard'
// import OrderCard from '@/components/captain/OrderCard'
// import toast from 'react-hot-toast'

// export default function CaptainDashboardPage() {
//   const router = useRouter()
//   const { currentCaptain, isAuthenticated, loading, captainFetch } = useCaptain()
//   const [dataLoading, setDataLoading] = useState(true)
//   const [orders, setOrders] = useState([])
//   const [tables, setTables] = useState([])
//   const [stats, setStats] = useState({
//     pendingOrders: 0,
//     activeOrders: 0,
//     occupiedTables: 0,
//     todayRevenue: 0,
//     todayOrders: 0
//   })

//   useEffect(() => {
//     if (!loading && !isAuthenticated) {
//       router.push('/captain/login')
//       return
//     }

//     if (isAuthenticated) {
//       fetchDashboardData()
//     }
//   }, [isAuthenticated, loading, router])

//   const fetchDashboardData = async () => {
//     try {
//       setDataLoading(true)

//       // Fetch orders
//       const ordersResponse = await captainFetch('/api/orders?limit=100')
//       const ordersData = await ordersResponse.json()

//       if (ordersData.success) {
//         setOrders(ordersData.data.orders)
//         calculateStats(ordersData.data.orders)
//       }

//       // Fetch tables
//       const tablesResponse = await captainFetch('/api/tables')
//       const tablesData = await tablesResponse.json()

//       if (tablesData.success) {
//         setTables(tablesData.data.tables)
//       }

//       setDataLoading(false)
//     } catch (error) {
//       console.error('Error fetching dashboard data:', error)
//       toast.error('Failed to load dashboard')
//       setDataLoading(false)
//     }
//   }

//   const calculateStats = (ordersData) => {
//     const pending = ordersData.filter(o => o.status === 'pending').length
//     const active = ordersData.filter(o => 
//       ['confirmed', 'preparing', 'ready'].includes(o.status)
//     ).length

//     // Today's orders
//     const today = new Date().toDateString()
//     const todayOrders = ordersData.filter(o => 
//       new Date(o.createdAt).toDateString() === today
//     )

//     const todayRevenue = todayOrders.reduce((sum, o) => sum + (o.total || 0), 0)

//     setStats({
//       pendingOrders: pending,
//       activeOrders: active,
//       occupiedTables: tables.filter(t => t.status === 'occupied').length,
//       todayRevenue,
//       todayOrders: todayOrders.length
//     })
//   }

//   const handleApproveOrder = async (order) => {
//     try {
//       const response = await captainFetch(`/api/orders/${order._id}/status`, {
//         method: 'PUT',
//         body: JSON.stringify({ status: 'confirmed' })
//       })

//       const result = await response.json()

//       if (result.success) {
//         toast.success(`Order ${order.orderNumber} approved!`)
//         fetchDashboardData() // Refresh data
//       } else {
//         toast.error(result.error || 'Failed to approve order')
//       }
//     } catch (error) {
//       console.error('Error approving order:', error)
//       toast.error('Failed to approve order')
//     }
//   }

//   const handleRejectOrder = async (order) => {
//     if (confirm(`Are you sure you want to reject order ${order.orderNumber}?`)) {
//       try {
//         const response = await captainFetch(`/api/orders/${order._id}/status`, {
//           method: 'PUT',
//           body: JSON.stringify({ status: 'rejected' })
//         })

//         const result = await response.json()

//         if (result.success) {
//           toast.error(`Order ${order.orderNumber} rejected`)
//           fetchDashboardData()
//         } else {
//           toast.error(result.error || 'Failed to reject order')
//         }
//       } catch (error) {
//         console.error('Error rejecting order:', error)
//         toast.error('Failed to reject order')
//       }
//     }
//   }

//   const handleViewDetails = (order) => {
//     router.push(`/captain/orders/${order._id}`)
//   }

//   if (loading || dataLoading) {
//     return (
//       <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 flex items-center justify-center">
//         <div className="text-center">
//           <div className="w-16 h-16 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
//           <p className="text-gray-600">Loading dashboard...</p>
//         </div>
//       </div>
//     )
//   }

//   const pendingOrders = orders.filter(o => o.status === 'pending')
//   const recentOrders = orders.slice(0, 4)

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50">
//       <CaptainNavbar />

//       <div className="max-w-7xl mx-auto container-padding py-8">
//         {/* Welcome Section */}
//         <div className="mb-8 animate-slide-up">
//           <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-3xl p-8 text-white shadow-2xl">
//             <div className="flex items-center justify-between">
//               <div>
//                 <h1 className="font-display text-4xl font-bold mb-2">
//                   Welcome back, {currentCaptain?.name}! 👋
//                 </h1>
//                 <p className="text-lg opacity-90">
//                   Here&apos;s what&apos;s happening today
//                 </p>
//               </div>
//               <div className="hidden md:block">
//                 <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
//                   <span className="text-5xl">🧑‍✈️</span>
//                 </div>
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* Stats Grid */}
//         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
//           <StatsCard
//             title="Pending Orders"
//             value={stats.pendingOrders}
//             icon="⏳"
//             color="yellow"
//             subtitle="Awaiting approval"
//             trend={stats.pendingOrders > 0 ? { 
//               isPositive: false, 
//               value: `${stats.pendingOrders} pending`, 
//               label: 'Need attention' 
//             } : null}
//           />
//           <StatsCard
//             title="Active Orders"
//             value={stats.activeOrders}
//             icon="🔥"
//             color="blue"
//             subtitle="In progress"
//           />
//           <StatsCard
//             title="Occupied Tables"
//             value={`${stats.occupiedTables}/${tables.length}`}
//             icon="🪑"
//             color="purple"
//             subtitle="Tables in use"
//           />
//           <StatsCard
//             title="Today's Revenue"
//             value={`₹${stats.todayRevenue.toFixed(0)}`}
//             icon="💰"
//             color="green"
//             subtitle={`From ${stats.todayOrders} orders`}
//           />
//         </div>

//         {/* Pending Orders Section */}
//         {pendingOrders.length > 0 && (
//           <div className="mb-8">
//             <div className="flex items-center justify-between mb-6">
//               <div>
//                 <h2 className="font-display text-2xl font-bold text-gray-900 flex items-center">
//                   <span className="mr-3">⏳</span>
//                   Pending Approvals
//                 </h2>
//                 <p className="text-gray-600 mt-1">{pendingOrders.length} orders waiting for your approval</p>
//               </div>
//               <button
//                 onClick={() => router.push('/captain/orders/pending')}
//                 className="px-4 py-2 bg-white border-2 border-primary-300 rounded-xl text-primary-600 font-medium hover:bg-primary-50 transition-all"
//               >
//                 View All →
//               </button>
//             </div>
//             <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//               {pendingOrders.slice(0, 2).map((order) => (
//                 <OrderCard
//                   key={order._id}
//                   order={order}
//                   onApprove={handleApproveOrder}
//                   onReject={handleRejectOrder}
//                   onViewDetails={handleViewDetails}
//                 />
//               ))}
//             </div>
//           </div>
//         )}

//         {/* Recent Orders Section */}
//         <div className="mb-8">
//           <div className="flex items-center justify-between mb-6">
//             <div>
//               <h2 className="font-display text-2xl font-bold text-gray-900 flex items-center">
//                 <span className="mr-3">📋</span>
//                 Recent Orders
//               </h2>
//               <p className="text-gray-600 mt-1">Latest orders</p>
//             </div>
//             <button
//               onClick={() => router.push('/captain/orders/active')}
//               className="px-4 py-2 bg-white border-2 border-gray-300 rounded-xl text-gray-700 font-medium hover:border-primary-300 hover:text-primary-600 transition-all"
//             >
//               View All →
//             </button>
//           </div>

//           {recentOrders.length > 0 ? (
//             <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//               {recentOrders.map((order) => (
//                 <OrderCard
//                   key={order._id}
//                   order={order}
//                   onApprove={handleApproveOrder}
//                   onReject={handleRejectOrder}
//                   onViewDetails={handleViewDetails}
//                   showActions={order.status === 'pending'}
//                 />
//               ))}
//             </div>
//           ) : (
//             <div className="bg-white rounded-2xl p-12 text-center shadow-md">
//               <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
//                 <span className="text-5xl">📋</span>
//               </div>
//               <h3 className="font-display text-xl font-bold text-gray-900 mb-2">
//                 No orders yet
//               </h3>
//               <p className="text-gray-600">
//                 Orders will appear here
//               </p>
//             </div>
//           )}
//         </div>

//         {/* Quick Actions */}
//         <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
//           <button
//             onClick={() => router.push('/captain/orders/pending')}
//             className="p-6 bg-white rounded-2xl border-2 border-gray-200 hover:border-primary-300 hover:shadow-lg transition-all text-left group"
//           >
//             <div className="flex items-center space-x-4">
//               <div className="w-14 h-14 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl flex items-center justify-center">
//                 <span className="text-2xl">⏳</span>
//               </div>
//               <div>
//                 <p className="font-bold text-gray-900 text-lg group-hover:text-primary-600 transition-colors">
//                   Pending Orders
//                 </p>
//                 <p className="text-sm text-gray-600">{stats.pendingOrders} waiting</p>
//               </div>
//             </div>
//           </button>

//           <button
//             onClick={() => router.push('/captain/tables')}
//             className="p-6 bg-white rounded-2xl border-2 border-gray-200 hover:border-primary-300 hover:shadow-lg transition-all text-left group"
//           >
//             <div className="flex items-center space-x-4">
//               <div className="w-14 h-14 bg-gradient-to-br from-purple-400 to-pink-500 rounded-xl flex items-center justify-center">
//                 <span className="text-2xl">🪑</span>
//               </div>
//               <div>
//                 <p className="font-bold text-gray-900 text-lg group-hover:text-primary-600 transition-colors">
//                   Tables
//                 </p>
//                 <p className="text-sm text-gray-600">{tables.length} total</p>
//               </div>
//             </div>
//           </button>

//           <button
//             onClick={() => router.push('/captain/profile')}
//             className="p-6 bg-white rounded-2xl border-2 border-gray-200 hover:border-primary-300 hover:shadow-lg transition-all text-left group"
//           >
//             <div className="flex items-center space-x-4">
//               <div className="w-14 h-14 bg-gradient-to-br from-blue-400 to-cyan-500 rounded-xl flex items-center justify-center">
//                 <span className="text-2xl">👤</span>
//               </div>
//               <div>
//                 <p className="font-bold text-gray-900 text-lg group-hover:text-primary-600 transition-colors">
//                   Profile
//                 </p>
//                 <p className="text-sm text-gray-600">{currentCaptain?.role}</p>
//               </div>
//             </div>
//           </button>
//         </div>
//       </div>
//     </div>
//   )
// }
'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useCaptain } from '@/context/CaptainContext'
import CaptainNavbar from '@/components/captain/CaptainNavbar'
import toast from 'react-hot-toast'

export default function CaptainTablesPage() {
  const router = useRouter()
  const { currentCaptain, isAuthenticated, captainFetch, loading: authLoading } = useCaptain()
  const [loading, setLoading] = useState(true)

  // Data states
  const [tables, setTables] = useState([])
  const [orders, setOrders] = useState([])
  const [menuItems, setMenuItems] = useState([])
  const [customersPerTable, setCustomersPerTable] = useState({})
  const [lastSyncTime, setLastSyncTime] = useState(null)
  const [bestTable, setBestTable] = useState(null) // New state for best table

  // View states
  const [selectedTable, setSelectedTable] = useState(null)
  const [selectedSubTable, setSelectedSubTable] = useState(null)
  const [subTables, setSubTables] = useState([])
  
  // Search states
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [selectedSearchIndex, setSelectedSearchIndex] = useState(-1)
  
  // Order building states
  const [pendingItems, setPendingItems] = useState([])
  const [confirmedItems, setConfirmedItems] = useState([])
  const [editingIndex, setEditingIndex] = useState(-1)
  
  // Refs
  const searchInputRef = useRef(null)
  const noteInputRefs = useRef([])
  const qtyInputRefs = useRef([])

  // Auto-refresh countdown
  const [timeUntilRefresh, setTimeUntilRefresh] = useState(300) // 5 minutes in seconds
  const [refreshProgress, setRefreshProgress] = useState(100)

  // ---------- Auth & Data Fetch ----------
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/captain/login')
      return
    }
    if (isAuthenticated) {
      fetchData()
      fetchAllMenuItems()
    }
  }, [isAuthenticated, authLoading, router])

  // ---------- Auto Refresh Every 5 Minutes ----------
  useEffect(() => {
    if (!isAuthenticated) return

    const refreshInterval = setInterval(() => {
      console.log('Auto-refreshing data...')
      fetchData(true) // Silent refresh (no loading spinner)
      setTimeUntilRefresh(300) // Reset countdown
      setRefreshProgress(100) // Reset progress
    }, 300000) // 5 minutes

    // Cleanup interval on unmount
    return () => {
      clearInterval(refreshInterval)
    }
  }, [isAuthenticated])

  // ---------- Countdown Timer for Auto Refresh ----------
  useEffect(() => {
    if (!isAuthenticated) return

    const countdownInterval = setInterval(() => {
      setTimeUntilRefresh(prev => {
        if (prev <= 1) return 300 // Reset to 5 minutes
        return prev - 1
      })
      setRefreshProgress(prev => {
        const newProgress = ((timeUntilRefresh - 1) / 300) * 100
        return newProgress < 0 ? 100 : newProgress
      })
    }, 1000) // Update every second

    return () => clearInterval(countdownInterval)
  }, [isAuthenticated, timeUntilRefresh])

  // ---------- Clear Best Table After Timeout ----------
  useEffect(() => {
    if (!bestTable) return

    const timeout = setTimeout(() => {
      setBestTable(null)
    }, 5 * 60 * 1000) // Clear after 5 minutes

    return () => clearTimeout(timeout)
  }, [bestTable])

  const fetchData = async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      
      const tablesResponse = await captainFetch('/api/tables')
      const tablesData = await tablesResponse.json()
      if (tablesData.success) {
        setTables(tablesData.data.tables)
      }

      const ordersResponse = await captainFetch('/api/orders?status=pending,confirmed,preparing,ready,served&populate=true')
      const ordersData = await ordersResponse.json()
      if (ordersData.success) {
        setOrders(ordersData.data.orders)
        
        const customerCount = {}
        ordersData.data.orders.forEach(order => {
          const baseTableNumber = String(order.tableNumber).replace(/[A-Z]/g, '')
          customerCount[baseTableNumber] = (customerCount[baseTableNumber] || 0) + 1
        })
        setCustomersPerTable(customerCount)

        // Determine the best table (most recent order)
        const latestOrder = ordersData.data.orders.reduce((latest, order) => {
          const orderTime = new Date(order.createdAt || order.updatedAt)
          if (!latest || orderTime > new Date(latest.createdAt || latest.updatedAt)) {
            return order
          }
          return latest
        }, null)
        if (latestOrder) {
          setBestTable(String(latestOrder.tableNumber).replace(/[A-Z]/g, ''))
        }

        if (selectedSubTable) {
          const updatedSubTableOrders = ordersData.data.orders.filter(order =>
            String(order.tableNumber) === String(selectedSubTable.tableNumber) &&
            ['pending', 'confirmed', 'preparing', 'ready', 'served'].includes(order.status)
          )
          
          const items = updatedSubTableOrders.flatMap(order =>
            order.items.map(item => ({
              itemCode: item.menuItem?.code || '0',
              itemName: item.menuItem?.name || item.name,
              note: item.specialInstructions || '',
              quantity: item.quantity,
              rate: item.price,
              totalAmount: item.price * item.quantity,
              orderId: order._id,
              itemId: item._id,
              isExisting: true
            }))
          )
          
          setConfirmedItems(items)
        }
      }
      
      setLastSyncTime(new Date())
      
      if (!silent) setLoading(false)
    } catch (error) {
      console.error('Error fetching data:', error)
      if (!silent) {
        toast.error('Failed to load tables')
        setLoading(false)
      }
    }
  }

  const fetchAllMenuItems = async () => {
    try {
      const response = await captainFetch('/api/menu/items')
      const data = await response.json()
      
      if (data.success) {
        setMenuItems(data.data.items || [])
      }
    } catch (error) {
      console.error('Error fetching all menu items:', error)
    }
  }

  const handleSearch = (e) => {
    const value = e.target.value
    setSearchQuery(value)
    
    if (value.length >= 2) {
      const filtered = menuItems.filter(item =>
        item.name.toLowerCase().includes(value.toLowerCase()) ||
        (item.code && item.code.toLowerCase().includes(value.toLowerCase()))
      ).slice(0, 10)
      setSearchResults(filtered)
      setSelectedSearchIndex(-1)
    } else {
      setSearchResults([])
      setSelectedSearchIndex(-1)
    }
  }

  const getAllOccupiedTables = () => {
    const occupiedTables = new Set()
    orders.forEach(order => {
      if (['pending', 'confirmed', 'preparing', 'ready', 'served'].includes(order.status)) {
        occupiedTables.add(String(order.tableNumber))
      }
    })
    return Array.from(occupiedTables).sort((a, b) => {
      const numA = parseInt(a.replace(/[A-Z]/g, ''))
      const numB = parseInt(b.replace(/[A-Z]/g, ''))
      if (numA !== numB) return numA - numB
      return a.localeCompare(b)
    })
  }

  const handleTableClick = (table) => {
    setSelectedTable(table)
    const subs = generateSubTables(table)
    setSubTables(subs)
    setSelectedSubTable(subs[0])
    
    loadSubTableOrders(subs[0])
    
    setPendingItems([])
    setEditingIndex(-1)
  }

  const generateSubTables = (mainTable) => {
    const baseTableNumber = String(mainTable.tableNumber)
    const allTableOrders = orders.filter(order => {
      const orderTableNum = String(order.tableNumber)
      return orderTableNum === baseTableNumber || 
             (orderTableNum.startsWith(baseTableNumber) && /^[0-9]+[A-Z]$/.test(orderTableNum))
    })
    
    const occupiedSubTables = new Set()
    allTableOrders.forEach(order => {
      occupiedSubTables.add(String(order.tableNumber))
    })
    
    const subs = []
    const mainOrders = orders.filter(o => String(o.tableNumber) === baseTableNumber)
    
    subs.push({
      id: mainTable._id,
      mainTableId: mainTable._id,
      tableNumber: baseTableNumber,
      displayLetter: '',
      occupied: mainOrders.length > 0
    })
    
    const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']
    let shouldContinue = mainOrders.length > 0
    
    for (let i = 0; i < letters.length && shouldContinue; i++) {
      const subTableNumber = `${baseTableNumber}${letters[i]}`
      const isOccupied = occupiedSubTables.has(subTableNumber)
      
      subs.push({
        id: `${mainTable._id}-${letters[i]}`,
        mainTableId: mainTable._id,
        tableNumber: subTableNumber,
        displayLetter: letters[i],
        occupied: isOccupied
      })
      
      shouldContinue = isOccupied
    }
    
    return subs
  }

  const loadSubTableOrders = (subTable) => {
    const subTableOrders = orders.filter(order =>
      String(order.tableNumber) === String(subTable.tableNumber) &&
      ['pending', 'confirmed', 'preparing', 'ready', 'served'].includes(order.status)
    )
    
    const items = subTableOrders.flatMap(order =>
      order.items.map(item => ({
        itemCode: item.menuItem?.code || '0',
        itemName: item.menuItem?.name || item.name,
        note: item.specialInstructions || '',
        quantity: item.quantity,
        rate: item.price,
        totalAmount: item.price * item.quantity,
        orderId: order._id,
        itemId: item._id,
        isExisting: true
      }))
    )
    
    setConfirmedItems(items)
  }

  const handleSearchKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedSearchIndex(prev => 
        prev < searchResults.length - 1 ? prev + 1 : 0
      )
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedSearchIndex(prev => 
        prev > 0 ? prev - 1 : searchResults.length - 1
      )
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (selectedSearchIndex >= 0 && selectedSearchIndex < searchResults.length) {
        addItemToSubRow(searchResults[selectedSearchIndex])
      }
    }
  }

  const addItemToSubRow = (menuItem) => {
    if (!selectedSubTable) {
      toast.error('Please select a table first')
      return
    }

    const newItem = {
      itemCode: menuItem.code || '0',
      itemName: menuItem.name,
      note: '',
      quantity: 1,
      rate: menuItem.price,
      totalAmount: menuItem.price,
      menuItemId: menuItem._id,
      isNew: true,
      tempId: Date.now()
    }

    setPendingItems([...pendingItems, newItem])
    setEditingIndex(pendingItems.length)
    setSearchQuery('')
    setSearchResults([])
    setSelectedSearchIndex(-1)
    
    setTimeout(() => {
      if (noteInputRefs.current[pendingItems.length]) {
        noteInputRefs.current[pendingItems.length].focus()
      }
    }, 100)
  }

  const handleNoteChange = (index, value) => {
    const updated = [...pendingItems]
    updated[index].note = value
    setPendingItems(updated)
  }

  const handleNoteKeyDown = (e, index) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (qtyInputRefs.current[index]) {
        qtyInputRefs.current[index].focus()
      }
    }
  }

  const handleQuantityChange = (index, value) => {
    const updated = [...pendingItems]
    const qty = parseInt(value) || 1
    updated[index].quantity = qty
    updated[index].totalAmount = qty * updated[index].rate
    setPendingItems(updated)
  }

  const handleQuantityKeyDown = async (e, index) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      await confirmPendingItem(index)
    }
  }

  const confirmPendingItem = async (index) => {
    const item = pendingItems[index]
    
    if (!selectedSubTable) {
      toast.error('No table selected')
      return
    }

    try {
      const optimisticItem = {
        ...item,
        isExisting: true,
        orderId: 'temp-' + Date.now()
      }
      
      setConfirmedItems([...confirmedItems, optimisticItem])
      setPendingItems(pendingItems.filter((_, i) => i !== index))
      setEditingIndex(-1)
      
      const orderData = {
        tableNumber: selectedSubTable.tableNumber,
        tableId: selectedSubTable.mainTableId,
        items: [{
          menuItem: item.menuItemId,
          quantity: item.quantity,
          specialInstructions: item.note,
          price: item.rate
        }],
        customer: { name: 'Walk-in Customer', phone: 'N/A' },
        notes: '',
        orderType: 'dine-in'
      }
      
      const response = await captainFetch('/api/orders/', {
        method: 'POST',
        body: JSON.stringify(orderData)
      })
      
      const result = await response.json()
      
      if (result.success) {
        await fetchData(true)
        setBestTable(String(selectedSubTable.tableNumber).replace(/[A-Z]/g, '')) // Set best table to current table
        searchInputRef.current?.focus()
        toast.success(`✓ ${item.itemName} added`)
      } else {
        setConfirmedItems(confirmedItems)
        setPendingItems([...pendingItems])
        toast.error(result.error || 'Failed to add item')
      }
    } catch (error) {
      console.error('Error confirming item:', error)
      setConfirmedItems(confirmedItems)
      setPendingItems([...pendingItems])
      toast.error('Failed to add item')
    }
  }

  const handleDeleteConfirmedItem = async (orderId, itemId) => {
    if (!confirm('Delete this item?')) return
    
    try {
      setConfirmedItems(confirmedItems.filter(item => item.itemId !== itemId))
      
      const order = orders.find(o => o._id === orderId)
      if (!order) {
        toast.error('Order not found')
        return
      }
      
      const updatedItems = order.items.filter(i => i._id !== itemId)
      
      if (updatedItems.length === 0) {
        const deleteResponse = await captainFetch(`/api/orders/${orderId}`, {
          method: 'DELETE'
        })
        const deleteResult = await deleteResponse.json()
        
        if (deleteResult.success) {
          await fetchData(true)
          toast.success('Item removed')
        } else {
          await fetchData(true)
          toast.error('Failed to remove item')
        }
      } else {
        const response = await captainFetch(`/api/orders/${orderId}`, {
          method: 'PUT',
          body: JSON.stringify({ items: updatedItems })
        })
        
        const result = await response.json()
        
        if (result.success) {
          await fetchData(true)
          toast.success('Item removed')
        } else {
          await fetchData(true)
          toast.error('Failed to remove item')
        }
      }
    } catch (error) {
      console.error('Error deleting item:', error)
      await fetchData(true)
      toast.error('Failed to remove item')
    }
  }

  const handleUpdateConfirmedQuantity = async (orderId, itemId, newQuantity) => {
    if (newQuantity < 1) return
    
    try {
      setConfirmedItems(confirmedItems.map(item => 
        item.itemId === itemId 
          ? { ...item, quantity: newQuantity, totalAmount: item.rate * newQuantity }
          : item
      ))
      
      const order = orders.find(o => o._id === orderId)
      if (!order) {
        toast.error('Order not found')
        return
      }
      
      const itemIndex = order.items.findIndex(i => i._id === itemId)
      if (itemIndex === -1) {
        toast.error('Item not found')
        return
      }
      
      order.items[itemIndex].quantity = newQuantity
      
      const response = await captainFetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        body: JSON.stringify({ items: order.items })
      })
      
      const result = await response.json()
      
      if (result.success) {
        await fetchData(true)
        toast.success('Quantity updated')
      } else {
        await fetchData(true)
        toast.error('Failed to update quantity')
      }
    } catch (error) {
      console.error('Error updating quantity:', error)
      await fetchData(true)
      toast.error('Failed to update quantity')
    }
  }

  const handleDeletePendingItem = (index) => {
    setPendingItems(pendingItems.filter((_, i) => i !== index))
    if (editingIndex === index) {
      setEditingIndex(-1)
    }
    searchInputRef.current?.focus()
  }

  const handlePrintKOT = async () => {
    if (!selectedSubTable) {
      toast.error('Please select a table first')
      return
    }

    if (confirmedItems.length === 0) {
      toast.error('No items to print')
      return
    }

    try {
      const tableOrders = orders.filter(order =>
        String(order.tableNumber) === String(selectedSubTable.tableNumber) &&
        ['pending', 'confirmed', 'preparing', 'ready', 'served'].includes(order.status)
      )

      const kotItems = confirmedItems.map(item => ({
        itemName: item.itemName,
        quantity: item.quantity,
        note: item.note || ""
      }))

      const response = await captainFetch("/api/print-kot", {
        method: "POST",
        body: JSON.stringify({
          tableNumber: selectedSubTable.tableNumber,
          items: kotItems,
          orderId: tableOrders.length > 0 ? tableOrders[0]._id : null
        })
      })

      const result = await response.json()

      if (result.success) {
        if (result.kotType === 'FRESH') {
          toast.success(`🖨️ FRESH KOT printed! (${result.itemsPrinted} items)`)
        } else {
          toast.success(`🖨️ SUPPLEMENT KOT printed! (${result.itemsPrinted} new items)`)
        }
      } else {
        toast.error(result.error || "Failed to print KOT")
      }
    } catch (error) {
      console.error("Error printing KOT:", error)
      toast.error("Failed to print KOT")
    }
  }

  const calculateTotals = () => {
    const allItems = [...confirmedItems, ...pendingItems]
    const subtotal = allItems.reduce((sum, item) => sum + item.totalAmount, 0)
    
    return { subtotal }
  }

  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if (e.key === 'F1') {
        e.preventDefault()
        handlePrintKOT()
        return
      }

      if (e.key === 'F9') {
        e.preventDefault()
        searchInputRef.current?.focus()
        return
      }
      
      if (e.key === 'Escape') {
        setSelectedTable(null)
        setSelectedSubTable(null)
        setPendingItems([])
        setConfirmedItems([])
        return
      }
    }

    window.addEventListener('keydown', handleGlobalKeyDown)
    return () => window.removeEventListener('keydown', handleGlobalKeyDown)
  }, [confirmedItems, selectedSubTable])

  const totals = calculateTotals()
  const allOccupiedTables = getAllOccupiedTables()

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-700">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50">
      <CaptainNavbar />
      
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-6">
        {/* Page Header */}
        <div className="mb-4 sm:mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-display text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 mb-1 sm:mb-2">
                🪑 Table Management
              </h1>
              <p className="text-sm sm:text-base text-gray-600">Manage orders and tables</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex flex-col items-center">
                <div className="relative w-14 h-14">
                  <svg className="w-14 h-14 transform -rotate-90">
                    <circle
                      cx="28"
                      cy="28"
                      r="24"
                      stroke="#e5e7eb"
                      strokeWidth="4"
                      fill="none"
                    />
                    <circle
                      cx="28"
                      cy="28"
                      r="24"
                      stroke="#10b981"
                      strokeWidth="4"
                      fill="none"
                      strokeDasharray={`${2 * Math.PI * 24}`}
                      strokeDashoffset={`${2 * Math.PI * 24 * (1 - refreshProgress / 100)}`}
                      className="transition-all duration-1000 ease-linear"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-xs font-bold text-green-600">
                      {Math.floor(timeUntilRefresh / 60)}:{(timeUntilRefresh % 60).toString().padStart(2, '0')}
                    </span>
                  </div>
                </div>
                <span className="text-[10px] text-gray-500 mt-1">Auto-sync</span>
              </div>

              <div className="flex flex-col gap-1">
                <button
                  onClick={() => {
                    toast.loading('Refreshing...', { id: 'manual-refresh' })
                    fetchData(true).then(() => {
                      toast.success('Data refreshed!', { id: 'manual-refresh' })
                      setTimeUntilRefresh(300)
                      setRefreshProgress(100)
                    })
                  }}
                  className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-white border-2 border-green-500 text-green-600 rounded-lg sm:rounded-xl font-semibold hover:bg-green-50 transition-all shadow-sm hover:shadow-md active:scale-95"
                >
                  <span className="text-lg">🔄</span>
                  <span className="text-xs sm:text-sm">Refresh</span>
                </button>
                {lastSyncTime && (
                  <div className="text-[10px] sm:text-xs text-gray-500 text-center">
                    {lastSyncTime.toLocaleTimeString('en-US', { 
                      hour: '2-digit', 
                      minute: '2-digit'
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Top Table Bar */}
        <div className="bg-white rounded-lg sm:rounded-2xl shadow-md border border-gray-200 sm:border-2 mb-4 sm:mb-6">
          <div className="overflow-x-auto">
            <div className="flex min-w-max">
              {tables.map((table) => {
                const isActive = selectedTable?._id === table._id
                const hasOrders = orders.some(o => 
                  String(o.tableNumber).startsWith(String(table.tableNumber)) &&
                  ['pending', 'confirmed', 'preparing', 'ready', 'served'].includes(o.status)
                )
                const customerCount = customersPerTable[String(table.tableNumber)] || 0
                const isBestTable = bestTable === String(table.tableNumber)
                
                return (
                  <button
                    key={table._id}
                    onClick={() => handleTableClick(table)}
                    className={`relative flex-shrink-0 w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-14 border-r border-gray-200 flex items-center justify-center font-bold text-sm sm:text-base transition-all ${
                      isActive 
                        ? 'bg-gradient-to-br from-green-500 to-emerald-600 text-white scale-105 shadow-lg' 
                        : hasOrders 
                        ? 'bg-gradient-to-br from-red-400 to-red-500 text-white hover:from-red-500 hover:to-red-600' 
                        : 'bg-white text-gray-700 hover:bg-gray-50'
                    } ${isBestTable ? 'ring-2 ring-yellow-500' : ''}`}
                  >
                    {table.tableNumber}
                    {customerCount > 1 && (
                      <span className="absolute -top-1 -right-1 text-[10px] sm:text-xs bg-yellow-500 text-white rounded-full w-4 h-4 sm:w-5 sm:h-5 flex items-center justify-center font-bold shadow">
                        {customerCount}
                      </span>
                    )}
                    {isBestTable && (
                      <span className="absolute -top-2 -left-2 text-[10px] bg-yellow-600 text-white rounded-full w-5 h-5 flex items-center justify-center font-bold shadow">
                        ★
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Main Content */}
        {selectedTable && selectedSubTable ? (
          <div className="bg-white rounded-lg sm:rounded-2xl shadow-md border border-gray-200 sm:border-2">
            <div className="bg-gradient-to-r from-green-100 to-emerald-100 border-b border-gray-200 sm:border-b-2 p-3 sm:p-4 rounded-t-lg sm:rounded-t-2xl">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 sm:gap-0">
                <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900">Order Details</h2>
                <div className="flex items-center gap-2 sm:gap-4">
                  <span className="text-xs sm:text-sm text-gray-600">
                    <span className="hidden sm:inline">{new Date().toLocaleDateString('en-GB')} </span>
                    {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className="text-xl sm:text-2xl font-bold text-green-600">₹{totals.subtotal.toFixed(1)}</span>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 border-b border-gray-200 p-2 sm:p-3 grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 text-xs sm:text-sm">
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                <span className="font-semibold text-gray-700 text-[10px] sm:text-xs">TABLE</span>
                <select
                  value={selectedSubTable?.id || ''}
                  onChange={(e) => {
                    const subTable = subTables.find(s => s.id === e.target.value)
                    setSelectedSubTable(subTable)
                    loadSubTableOrders(subTable)
                    setPendingItems([])
                  }}
                  className="bg-white border border-gray-300 sm:border-2 px-2 py-1 sm:px-3 sm:py-1.5 rounded-md sm:rounded-lg text-green-700 font-bold focus:outline-none focus:border-green-500 text-xs sm:text-sm"
                >
                  {subTables.map(sub => (
                    <option key={sub.id} value={sub.id}>
                      {sub.tableNumber}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                <span className="font-semibold text-gray-700 text-[10px] sm:text-xs">ORDER</span>
                <span className="bg-white border border-gray-300 sm:border-2 px-2 py-1 sm:px-3 sm:py-1.5 rounded-md sm:rounded-lg text-gray-800 font-medium text-xs sm:text-sm">
                  {confirmedItems[0]?.orderId?.slice(-5) || '-----'}
                </span>
              </div>
              
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                <span className="font-semibold text-gray-700 text-[10px] sm:text-xs">TIME</span>
                <span className="bg-white border border-gray-300 sm:border-2 px-2 py-1 sm:px-3 sm:py-1.5 rounded-md sm:rounded-lg text-gray-800 font-medium text-xs sm:text-sm">
                  {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
                </span>
              </div>
              
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                <span className="font-semibold text-gray-700 text-[10px] sm:text-xs">DATE</span>
                <span className="bg-green-50 border border-green-300 sm:border-2 px-2 py-1 sm:px-3 sm:py-1.5 rounded-md sm:rounded-lg text-gray-800 font-medium text-xs sm:text-sm">
                  {new Date().toLocaleDateString('en-GB').replace(/\//g, '-')}
                </span>
              </div>
            </div>

            <div className="flex flex-col lg:flex-row gap-3 sm:gap-4 p-3 sm:p-4">
              <div className="flex-1 flex flex-col gap-3 sm:gap-4">
                <div className="bg-gray-50 border border-gray-200 sm:border-2 p-2 sm:p-3 rounded-lg sm:rounded-xl flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                  <label className="font-semibold text-gray-700 text-xs sm:text-sm whitespace-nowrap">
                    <span className="hidden sm:inline">Search ( F9 )</span>
                    <span className="sm:hidden">Search</span>
                  </label>
                  <div className="relative flex-1">
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={handleSearch}
                      onKeyDown={handleSearchKeyDown}
                      className="w-full bg-white border border-gray-300 sm:border-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg text-sm sm:text-base focus:outline-none focus:border-green-500"
                      placeholder="Search items..."
                      autoFocus
                    />
                    {searchResults.length > 0 && (
                      <div className="absolute z-50 w-full bg-white border border-gray-300 sm:border-2 mt-1 max-h-60 overflow-y-auto shadow-xl rounded-lg">
                        {searchResults.map((item, idx) => (
                          <div
                            key={item._id}
                            onClick={() => addItemToSubRow(item)}
                            className={`p-2 sm:p-3 cursor-pointer border-b border-gray-200 hover:bg-green-50 transition-colors ${
                              idx === selectedSearchIndex ? 'bg-green-100 font-semibold' : ''
                            }`}
                          >
                            <div className="flex justify-between text-sm sm:text-base">
                              <span className="font-semibold">{item.name}</span>
                              <span className="text-green-600 font-bold">₹{item.price}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex-1 bg-white border border-gray-200 sm:border-2 rounded-lg sm:rounded-xl overflow-hidden flex flex-col">
                  <div className="overflow-x-auto overflow-y-auto flex-1">
                    <table className="hidden sm:table w-full text-xs sm:text-sm">
                      <thead className="bg-gradient-to-r from-gray-100 to-gray-200 text-gray-800 sticky top-0">
                        <tr>
                          <th className="border-r border-gray-300 p-2 sm:p-3 text-left w-16 sm:w-20">Code</th>
                          <th className="border-r border-gray-300 p-2 sm:p-3 text-left">Item Name</th>
                          <th className="border-r border-gray-300 p-2 sm:p-3 text-left w-24 sm:w-32">Note</th>
                          <th className="border-r border-gray-300 p-2 sm:p-3 text-center w-16 sm:w-20">Qty</th>
                          <th className="border-r border-gray-300 p-2 sm:p-3 text-right w-20 sm:w-24">Rate</th>
                          <th className="border-r border-gray-300 p-2 sm:p-3 text-right w-20 sm:w-24">Amount</th>
                          <th className="p-2 sm:p-3 text-center w-12 sm:w-16">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {confirmedItems.map((item, idx) => (
                          <tr key={`confirmed-${idx}`} className="border-b border-gray-200 hover:bg-gray-50">
                            <td className="border-r border-gray-200 p-2 sm:p-3">{item.itemCode}</td>
                            <td className="border-r border-gray-200 p-2 sm:p-3 font-semibold">{item.itemName}</td>
                            <td className="border-r border-gray-200 p-2 sm:p-3 text-xs text-gray-600">{item.note}</td>
                            <td className="border-r border-gray-200 p-2 sm:p-3">
                              <input
                                type="number"
                                min="1"
                                value={item.quantity}
                                onChange={(e) => handleUpdateConfirmedQuantity(item.orderId, item.itemId, parseInt(e.target.value) || 1)}
                                className="w-full bg-white border border-gray-300 sm:border-2 px-1 sm:px-2 py-1 text-center rounded-md sm:rounded-lg focus:outline-none focus:border-green-500"
                              />
                            </td>
                            <td className="border-r border-gray-200 p-2 sm:p-3 text-right">{item.rate}</td>
                            <td className="border-r border-gray-200 p-2 sm:p-3 text-right font-semibold">{item.totalAmount}</td>
                            <td className="p-2 sm:p-3 text-center">
                              <button
                                onClick={() => handleDeleteConfirmedItem(item.orderId, item.itemId)}
                                className="text-red-500 hover:text-red-700 font-bold text-base sm:text-lg"
                                title="Delete"
                              >
                                ✕
                              </button>
                            </td>
                          </tr>
                        ))}
                        
                        {pendingItems.map((item, idx) => (
                          <tr key={`pending-${idx}`} className="border-b-2 border-green-400 bg-green-50">
                            <td className="border-r border-green-200 p-2 sm:p-3">{item.itemCode}</td>
                            <td className="border-r border-green-200 p-2 sm:p-3 font-bold text-green-700">{item.itemName}</td>
                            <td className="border-r border-green-200 p-2 sm:p-3">
                              <input
                                ref={el => noteInputRefs.current[idx] = el}
                                type="text"
                                value={item.note}
                                onChange={(e) => handleNoteChange(idx, e.target.value)}
                                onKeyDown={(e) => handleNoteKeyDown(e, idx)}
                                className="w-full bg-white border border-green-400 sm:border-2 px-1 sm:px-2 py-1 text-xs rounded-md sm:rounded-lg focus:outline-none focus:border-green-600"
                                placeholder="Add note..."
                              />
                            </td>
                            <td className="border-r border-green-200 p-2 sm:p-3">
                              <input
                                ref={el => qtyInputRefs.current[idx] = el}
                                type="number"
                                min="1"
                                value={item.quantity}
                                onChange={(e) => handleQuantityChange(idx, e.target.value)}
                                onKeyDown={(e) => handleQuantityKeyDown(e, idx)}
                                className="w-full bg-white border border-green-400 sm:border-2 px-1 sm:px-2 py-1 text-center rounded-md sm:rounded-lg focus:outline-none focus:border-green-600"
                              />
                            </td>
                            <td className="border-r border-green-200 p-2 sm:p-3 text-right font-semibold">{item.rate}</td>
                            <td className="border-r border-green-200 p-2 sm:p-3 text-right font-bold text-green-700">{item.totalAmount}</td>
                            <td className="p-2 sm:p-3 text-center">
                              <button
                                onClick={() => handleDeletePendingItem(idx)}
                                className="text-red-500 hover:text-red-700 font-bold text-base sm:text-lg"
                                title="Delete"
                              >
                                ✕
                              </button>
                            </td>
                          </tr>
                        ))}
                        
                        {confirmedItems.length === 0 && pendingItems.length === 0 && (
                          <tr>
                            <td colSpan="7" className="p-8 sm:p-12 text-center text-gray-500">
                              <div className="text-sm sm:text-base">Press F9 to search and add items</div>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>

                    <div className="sm:hidden space-y-2 p-2">
                      {confirmedItems.map((item, idx) => (
                        <div key={`confirmed-mobile-${idx}`} className="bg-white border-2 border-gray-200 rounded-lg p-3">
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex-1">
                              <div className="font-bold text-gray-900 text-sm">{item.itemName}</div>
                              <div className="text-xs text-gray-500">Code: {item.itemCode}</div>
                              {item.note && <div className="text-xs text-gray-600 italic mt-1">{item.note}</div>}
                            </div>
                            <button
                              onClick={() => handleDeleteConfirmedItem(item.orderId, item.itemId)}
                              className="text-red-500 hover:text-red-700 font-bold text-lg ml-2"
                            >
                              ✕
                            </button>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <div>
                              <span className="text-gray-600">Qty:</span>
                              <input
                                type="number"
                                min="1"
                                value={item.quantity}
                                onChange={(e) => handleUpdateConfirmedQuantity(item.orderId, item.itemId, parseInt(e.target.value) || 1)}
                                className="w-full mt-1 bg-white border-2 border-gray-300 px-2 py-1 text-center rounded-lg"
                              />
                            </div>
                            <div className="text-center">
                              <div className="text-gray-600">Rate</div>
                              <div className="font-semibold mt-1">₹{item.rate}</div>
                            </div>
                            <div className="text-right">
                              <div className="text-gray-600">Amount</div>
                              <div className="font-bold text-green-600 mt-1">₹{item.totalAmount}</div>
                            </div>
                          </div>
                        </div>
                      ))}

                      {pendingItems.map((item, idx) => (
                        <div key={`pending-mobile-${idx}`} className="bg-green-50 border-2 border-green-400 rounded-lg p-3">
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex-1">
                              <div className="font-bold text-green-700 text-sm">{item.itemName}</div>
                              <div className="text-xs text-gray-600">Code: {item.itemCode}</div>
                            </div>
                            <button
                              onClick={() => handleDeletePendingItem(idx)}
                              className="text-red-500 hover:text-red-700 font-bold text-lg ml-2"
                            >
                              ✕
                            </button>
                          </div>
                          <input
                            ref={el => noteInputRefs.current[idx] = el}
                            type="text"
                            value={item.note}
                            onChange={(e) => handleNoteChange(idx, e.target.value)}
                            onKeyDown={(e) => handleNoteKeyDown(e, idx)}
                            className="w-full bg-white border-2 border-green-400 px-3 py-1.5 text-xs rounded-lg mb-2"
                            placeholder="Add note..."
                          />
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <div>
                              <span className="text-gray-600">Qty:</span>
                              <input
                                ref={el => qtyInputRefs.current[idx] = el}
                                type="number"
                                min="1"
                                value={item.quantity}
                                onChange={(e) => handleQuantityChange(idx, e.target.value)}
                                onKeyDown={(e) => handleQuantityKeyDown(e, idx)}
                                className="w-full mt-1 bg-white border-2 border-green-400 px-2 py-1 text-center rounded-lg"
                              />
                            </div>
                            <div className="text-center">
                              <div className="text-gray-600">Rate</div>
                              <div className="font-semibold mt-1">₹{item.rate}</div>
                            </div>
                            <div className="text-right">
                              <div className="text-gray-600">Amount</div>
                              <div className="font-bold text-green-600 mt-1">₹{item.totalAmount}</div>
                            </div>
                          </div>
                        </div>
                      ))}

                      {confirmedItems.length === 0 && pendingItems.length === 0 && (
                        <div className="p-8 text-center text-gray-500">
                          <div className="text-sm">Tap search to add items</div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-gray-50 to-gray-100 border border-gray-200 sm:border-2 rounded-lg sm:rounded-xl p-3 sm:p-4 flex justify-between items-center">
                  <div className="flex gap-2 sm:gap-4 items-center">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-700 text-xs sm:text-sm">Total</span>
                      <span className="bg-white border-2 border-green-500 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg font-bold text-green-700 text-base sm:text-lg">
                        ₹{totals.subtotal.toFixed(0)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:gap-4">
                  <button 
                    onClick={handlePrintKOT}
                    className="bg-gradient-to-br from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white font-bold py-2.5 sm:py-3 rounded-lg sm:rounded-xl border-2 border-purple-700 shadow-lg hover:shadow-xl transition-all"
                  >
                    <div className="text-sm sm:text-base">
                      🖨️ <span className="hidden sm:inline">Print</span> KOT<span className="hidden sm:inline"> (F1)</span>
                    </div>
                  </button>
                  <button
                    onClick={() => {
                      setSelectedTable(null)
                      setSelectedSubTable(null)
                      setPendingItems([])
                      setConfirmedItems([])
                    }}
                    className="bg-gradient-to-br from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700 text-white font-bold py-2.5 sm:py-3 rounded-lg sm:rounded-xl border-2 border-gray-700 shadow-lg hover:shadow-xl transition-all"
                  >
                    <span className="text-sm sm:text-base">Close<span className="hidden sm:inline"> (ESC)</span></span>
                  </button>
                </div>
              </div>

              <div className="hidden lg:block w-64">
                <div className="bg-green-50 border-2 border-green-500 rounded-xl p-3 flex flex-col h-full">
                  <div className="text-center mb-3">
                    <h3 className="font-bold text-base text-green-700">🔥 RUNNING ORDERS</h3>
                    <div className="text-xs text-green-600 font-medium">{allOccupiedTables.length} active tables</div>
                  </div>
                  <div className="space-y-2 overflow-y-auto flex-1">
                    {allOccupiedTables.map(tableNum => (
                      <button
                        key={tableNum}
                        onClick={() => {
                          const baseTableNum = String(tableNum).replace(/[A-Z]/g, '')
                          const table = tables.find(t => String(t.tableNumber) === baseTableNum)
                          if (table) {
                            handleTableClick(table)
                            const subs = generateSubTables(table)
                            const subTable = subs.find(s => String(s.tableNumber) === tableNum)
                            if (subTable) {
                              setSelectedSubTable(subTable)
                              loadSubTableOrders(subTable)
                            }
                          }
                        }}
                        className={`w-full flex items-center justify-center p-2 rounded-lg border-2 text-sm transition-all ${
                          selectedSubTable?.tableNumber === tableNum
                            ? 'bg-gradient-to-br from-green-500 to-emerald-600 border-green-600 text-white font-bold shadow-lg'
                            : 'bg-white border-green-300 text-green-600 hover:bg-green-100 hover:border-green-400'
                        }`}
                      >
                        <span className="font-bold">Table {tableNum}</span>
                      </button>
                    ))}
                    {allOccupiedTables.length === 0 && (
                      <div className="text-xs text-center text-gray-500 py-8">No running orders</div>
                    )}
                  </div>
                </div>
              </div>

              <div className="lg:hidden">
                <details className="bg-green-50 border-2 border-green-500 rounded-xl">
                  <summary className="p-3 cursor-pointer font-bold text-green-700 flex items-center justify-between">
                    <span>🔥 Running Orders ({allOccupiedTables.length})</span>
                    <span className="text-xs">Tap to expand</span>
                  </summary>
                  <div className="p-3 pt-0 grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto">
                    {allOccupiedTables.map(tableNum => (
                      <button
                        key={tableNum}
                        onClick={() => {
                          const baseTableNum = String(tableNum).replace(/[A-Z]/g, '')
                          const table = tables.find(t => String(t.tableNumber) === baseTableNum)
                          if (table) {
                            handleTableClick(table)
                            const subs = generateSubTables(table)
                            const subTable = subs.find(s => String(s.tableNumber) === tableNum)
                            if (subTable) {
                              setSelectedSubTable(subTable)
                              loadSubTableOrders(subTable)
                            }
                          }
                        }}
                        className={`p-2 rounded-lg border-2 text-xs font-bold transition-all ${
                          selectedSubTable?.tableNumber === tableNum
                            ? 'bg-gradient-to-br from-green-500 to-emerald-600 border-green-600 text-white shadow-lg'
                            : 'bg-white border-green-300 text-green-600'
                        }`}
                      >
                        {tableNum}
                      </button>
                    ))}
                  </div>
                </details>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-lg sm:rounded-2xl shadow-md border border-gray-200 sm:border-2 p-8 sm:p-12 lg:p-16 text-center">
            <div className="w-24 h-24 sm:w-32 sm:h-32 bg-gradient-to-br from-green-100 to-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6">
              <span className="text-4xl sm:text-5xl lg:text-6xl">🪑</span>
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-gray-900 mb-2">
              Select a table to start
            </h3>
            <p className="text-sm sm:text-base text-gray-600">
              Choose a table from the bar above to view and manage orders
            </p>
          </div>
        )}
      </div>
    </div>
  )
}