'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAdmin } from '@/context/AdminContext'
import AdminSidebar from '@/components/admin/AdminSidebar'
import toast from 'react-hot-toast'

export default function TablesManagementPage() {
  const router = useRouter()
  const { currentAdmin, isAuthenticated, adminFetch, loading: authLoading } = useAdmin()
  const [loading, setLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [showShiftModal, setShowShiftModal] = useState(false);
  const [ordersToShift, setOrdersToShift] = useState([]); // Change to array to support multiple orders
  // Data states
  const [tables, setTables] = useState([])
  const [orders, setOrders] = useState([])
  const [allOrders, setAllOrders] = useState([])
  const [menuItems, setMenuItems] = useState([])
  const [customersPerTable, setCustomersPerTable] = useState({})

  // View states
  const [selectedTable, setSelectedTable] = useState(null)
  const [selectedSubTable, setSelectedSubTable] = useState(null)
  const [subTables, setSubTables] = useState([])
  const [showBilling, setShowBilling] = useState(false)
  const [selectedPaidOrder, setSelectedPaidOrder] = useState(null)
  const [selectedUnpaidOrder, setSelectedUnpaidOrder] = useState(null)
  const [showDailyCollection, setShowDailyCollection] = useState(true)
  const [isParcelMode, setIsParcelMode] = useState(false)

  // Search states
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [selectedSearchIndex, setSelectedSearchIndex] = useState(-1)

  // Order building states
  const [pendingItems, setPendingItems] = useState([])
  const [confirmedItems, setConfirmedItems] = useState([])
  const [editingIndex, setEditingIndex] = useState(-1)

  // Billing states
  const [isAC, setIsAC] = useState(false)
  const [paymentMode, setPaymentMode] = useState('cash')
  const [splitPayment, setSplitPayment] = useState(false)
  const [cashAmount, setCashAmount] = useState('')
  const [onlineAmount, setOnlineAmount] = useState('')
  const [discount, setDiscount] = useState(0)
  const [comments, setComments] = useState('')
  const [generatedBill, setGeneratedBill] = useState(null)
  const [processing, setProcessing] = useState(false)
  const [showPaymentModal, setShowPaymentModal] = useState(false)

  // Refs
  const searchInputRef = useRef(null)
  const noteInputRefs = useRef([])
  const qtyInputRefs = useRef([])
  const prevOrdersRef = useRef([]) // Track previous orders for new order detection

  // Voice notification function
  const playNotification = (tableNum) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(`New order received at table number ${tableNum}`)
      utterance.rate = 0.9
      window.speechSynthesis.speak(utterance)
    }
  }

  // ---------- Auth & Data Fetch ----------
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/admin/login')
      return
    }
    if (isAuthenticated) {
      fetchData()
      fetchAllMenuItems()

      // Auto-refresh every 15 seconds
      const interval = setInterval(() => {
        fetchData(true) // silent refresh
      }, 15000)

      return () => clearInterval(interval)
    }
  }, [isAuthenticated, authLoading, router])

  const fetchData = async (silent = false) => {
    try {
      if (!silent) setLoading(true)

      const tablesResponse = await adminFetch('/api/tables')
      const tablesData = await tablesResponse.json()
      if (tablesData.success) {
        setTables(tablesData.data.tables)
      }

      const ordersResponse = await adminFetch('/api/orders?status=pending,confirmed,preparing,ready,served&populate=true')
      const ordersData = await ordersResponse.json()
      if (ordersData.success) {
        const currentOrders = ordersData.data.orders
        setOrders(currentOrders)

        // Check for new orders
        if (prevOrdersRef.current.length > 0) {
          const newOrders = currentOrders.filter(curr =>
            !prevOrdersRef.current.some(prev => prev._id === curr._id)
          )

          if (newOrders.length > 0) {
            // Play notification for the first new order found
            const tableNum = newOrders[0].tableNumber
            playNotification(tableNum)
            toast.success(`New order at Table ${tableNum}!`)
          }
        }

        // Update ref
        prevOrdersRef.current = currentOrders

        const customerCount = {}
        currentOrders.forEach(order => {
          const baseTableNumber = String(order.tableNumber).replace(/[A-Z]/g, '')
          customerCount[baseTableNumber] = (customerCount[baseTableNumber] || 0) + 1
        })
        setCustomersPerTable(customerCount)

        if (selectedSubTable) {
          const updatedSubTableOrders = currentOrders.filter(order =>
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

      const allOrdersResponse = await adminFetch('/api/orders?populate=true')
      const allOrdersData = await allOrdersResponse.json()
      if (allOrdersData.success) {
        setAllOrders(allOrdersData.data.orders)
      }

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
      const response = await adminFetch('/api/menu/items')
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

  const getTodayPaidOrders = () => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    return allOrders.filter(order => {
      if (order.status !== 'completed') return false
      const orderDate = new Date(order.completedAt || order.createdAt)
      orderDate.setHours(0, 0, 0, 0)
      return orderDate.getTime() === today.getTime()
    })
  }

  const getTodayUnpaidOrders = () => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    return allOrders.filter(order => {
      if (!['pending', 'confirmed', 'preparing', 'ready', 'served'].includes(order.status)) return false
      const orderDate = new Date(order.createdAt)
      orderDate.setHours(0, 0, 0, 0)
      return orderDate.getTime() === today.getTime()
    })
  }

  const calculateDailyCollection = () => {
    const todayPaid = getTodayPaidOrders()

    let cashTotal = 0
    let onlineTotal = 0

    todayPaid.forEach(order => {
      const paymentMode = order.paymentMode || 'cash'

      if (paymentMode === 'cash') {
        cashTotal += order.cashAmount || order.total
      } else if (paymentMode === 'online' || paymentMode === 'card') {
        onlineTotal += order.onlineAmount || order.total
      } else if (paymentMode === 'split') {
        cashTotal += order.cashAmount || 0
        onlineTotal += order.onlineAmount || 0
      }
    })

    return {
      cash: cashTotal,
      credit: onlineTotal,
      total: cashTotal + onlineTotal
    }
  }

  // NEW: Get all occupied tables across the restaurant
  const getAllOccupiedTables = () => {
    const occupiedTables = new Set()
    orders.forEach(order => {
      if (['pending', 'confirmed', 'preparing', 'ready', 'served'].includes(order.status)) {
        occupiedTables.add(String(order.tableNumber))
      }
    })
    return Array.from(occupiedTables).sort((a, b) => {
      // Put PARCEL at the end
      if (a === 'PARCEL') return 1
      if (b === 'PARCEL') return -1

      const numA = parseInt(a.replace(/[A-Z]/g, ''))
      const numB = parseInt(b.replace(/[A-Z]/g, ''))
      if (numA !== numB) return numA - numB
      return a.localeCompare(b)
    })
  }

  const handlePaidOrderClick = (order) => {
    setSelectedPaidOrder(order)
    setSelectedUnpaidOrder(null)

    const items = order.items.map(item => ({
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

    setConfirmedItems(items)
    setPendingItems([])

    if (order.table) {
      setSelectedTable(order.table)
      const subs = generateSubTables(order.table)
      setSubTables(subs)
      const subTable = subs.find(s => String(s.tableNumber) === String(order.tableNumber)) || subs[0]
      setSelectedSubTable(subTable)
    }
  }

  const handleUnpaidOrderClick = (order) => {
    setSelectedUnpaidOrder(order)
    setSelectedPaidOrder(null)

    const items = order.items.map(item => ({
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

    setConfirmedItems(items)
    setPendingItems([])

    if (order.table) {
      setSelectedTable(order.table)
      const subs = generateSubTables(order.table)
      setSubTables(subs)
      const subTable = subs.find(s => String(s.tableNumber) === String(order.tableNumber)) || subs[0]
      setSelectedSubTable(subTable)
    }
  }

  const handleTableClick = (table) => {
    setSelectedTable(table)
    const subs = generateSubTables(table)
    setSubTables(subs)
    setSelectedSubTable(subs[0])

    loadSubTableOrders(subs[0])

    setPendingItems([])
    setEditingIndex(-1)
    setShowBilling(false)
    setSelectedPaidOrder(null)
    setSelectedUnpaidOrder(null)
    setIsParcelMode(false)

    // Auto-focus search input
    setTimeout(() => {
      searchInputRef.current?.focus()
    }, 100)
  }

  const handleParcelClick = () => {
    setIsParcelMode(true)
    setSelectedTable(null)
    setSelectedSubTable({
      id: 'parcel',
      mainTableId: null,
      tableNumber: 'PARCEL',
      displayLetter: '',
      occupied: false
    })
    setSubTables([])

    // Load existing parcel orders
    const parcelOrders = orders.filter(order =>
      String(order.tableNumber) === 'PARCEL' &&
      ['pending', 'confirmed', 'preparing', 'ready', 'served'].includes(order.status)
    )

    const items = parcelOrders.flatMap(order =>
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
    setPendingItems([])
    setEditingIndex(-1)
    setShowBilling(false)
    setSelectedPaidOrder(null)
    setSelectedUnpaidOrder(null)

    // Auto-focus search input
    setTimeout(() => {
      searchInputRef.current?.focus()
    }, 100)
  }

  const handleShiftOrder = async (newTable) => {
    if (!ordersToShift.length || !selectedSubTable) {
      toast.error('No orders selected to shift');
      return;
    }

    try {
      setProcessing(true);

      let targetTableNumber = newTable.tableNumber;
      let targetTableId = newTable._id;

      // Handle shifting to PARCEL
      if (targetTableNumber === 'PARCEL') {
        targetTableId = null;
      } else {
        // Check if the target table is occupied
        const isTargetOccupied = orders.some(
          (o) =>
            String(o.tableNumber) === String(newTable.tableNumber) &&
            ['pending', 'confirmed', 'preparing', 'ready', 'served'].includes(o.status)
        );

        if (isTargetOccupied) {
          // Get the next available sub-table
          const availableSubTable = generateSubTables(newTable, true);
          if (availableSubTable.tableNumber === newTable.tableNumber) {
            toast.error('No available sub-tables for this table');
            setProcessing(false);
            return;
          }
          targetTableNumber = availableSubTable.tableNumber;
          targetTableId = availableSubTable.mainTableId;
        }
      }

      const response = await adminFetch('/api/orders/bulk-shift-table', {
        method: 'PUT',
        body: JSON.stringify({
          orderIds: ordersToShift.map((order) => order._id),
          newTableId: targetTableId,
          newTableNumber: targetTableNumber,
        }),
      });

      const result = await response.json();

      if (result.success) {
        toast.success(`Orders shifted to Table ${targetTableNumber}`);
        setShowShiftModal(false);
        setOrdersToShift([]);
        await fetchData(true);
        setSelectedTable(null);
        setSelectedSubTable(null);
        setConfirmedItems([]);
        setPendingItems([]);
      } else {
        toast.error(result.error || 'Failed to shift orders');
      }
    } catch (error) {
      console.error('Error shifting orders:', error);
      toast.error('Failed to shift orders');
    } finally {
      setProcessing(false);
    }
  };
  const generateSubTables = (mainTable, forAssignment = false) => {
    const baseTableNumber = String(mainTable.tableNumber);
    const allTableOrders = orders.filter((order) => {
      const orderTableNum = String(order.tableNumber);
      return (
        orderTableNum === baseTableNumber ||
        (orderTableNum.startsWith(baseTableNumber) && /^[0-9]+[A-Z]$/.test(orderTableNum))
      );
    });

    const occupiedSubTables = new Set();
    allTableOrders.forEach((order) => {
      occupiedSubTables.add(String(order.tableNumber));
    });

    const subs = [];
    const mainOrders = orders.filter((o) => String(o.tableNumber) === baseTableNumber);

    subs.push({
      id: mainTable._id,
      mainTableId: mainTable._id,
      tableNumber: baseTableNumber,
      displayLetter: '',
      occupied: mainOrders.length > 0,
    });

    const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
    let shouldContinue = mainOrders.length > 0;

    for (let i = 0; i < letters.length && (shouldContinue || forAssignment); i++) {
      const subTableNumber = `${baseTableNumber}${letters[i]}`;
      const isOccupied = occupiedSubTables.has(subTableNumber);

      subs.push({
        id: `${mainTable._id}-${letters[i]}`,
        mainTableId: mainTable._id,
        tableNumber: subTableNumber,
        displayLetter: letters[i],
        occupied: isOccupied,
      });

      shouldContinue = isOccupied;
    }

    // If forAssignment, return the first non-occupied sub-table or main table
    if (forAssignment) {
      const availableSubTable = subs.find((sub) => !sub.occupied);
      return availableSubTable || subs[0]; // Fallback to main table if no sub-tables available
    }

    return subs;
  };

  const loadSubTableOrders = (subTable) => {
    const subTableOrders = orders.filter(
      (order) =>
        String(order.tableNumber) === String(subTable.tableNumber) &&
        ['pending', 'confirmed', 'preparing', 'ready', 'served'].includes(order.status)
    );

    const items = subTableOrders.flatMap((order) =>
      order.items.map((item) => ({
        itemCode: item.menuItem?.code || '0',
        itemName: item.menuItem?.name || item.name,
        note: item.specialInstructions || '',
        quantity: item.quantity,
        rate: item.price,
        totalAmount: item.price * item.quantity,
        orderId: order._id,
        itemId: item._id,
        isExisting: true,
      }))
    );

    setConfirmedItems(items);
    setSelectedPaidOrder(null);
    setSelectedUnpaidOrder(null);
  };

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
      // Auto-add first result if no selection made, otherwise add selected item
      if (searchResults.length > 0) {
        const itemToAdd = selectedSearchIndex >= 0 && selectedSearchIndex < searchResults.length
          ? searchResults[selectedSearchIndex]
          : searchResults[0]
        addItemToSubRow(itemToAdd)
      }
    }
  }

  const addItemToSubRow = (menuItem) => {
    if (!selectedSubTable) {
      toast.error('Please select a table or parcel first')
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

      const response = await adminFetch('/api/orders/', {
        method: 'POST',
        body: JSON.stringify(orderData)
      })

      const result = await response.json()

      if (result.success) {
        await fetchData(true)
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
        const deleteResponse = await adminFetch(`/api/orders/${orderId}`, {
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
        const response = await adminFetch(`/api/orders/${orderId}`, {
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

      const response = await adminFetch(`/api/orders/${orderId}`, {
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

  // NEW: Direct KOT Print Function (F1)
  // Direct KOT Print to Network Printer (F1)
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
      // Get all order IDs for this table
      const tableOrders = orders.filter(order =>
        String(order.tableNumber) === String(selectedSubTable.tableNumber) &&
        ['pending', 'confirmed', 'preparing', 'ready', 'served'].includes(order.status)
      );

      const kotItems = confirmedItems.map(item => ({
        itemName: item.itemName,
        quantity: item.quantity,
        note: item.note || ""
      }))

      const response = await adminFetch("/api/print-kot", {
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

  // ---------- Billing Functions ----------
  const calculateSubtotal = () => {
    return confirmedItems.reduce((sum, item) => sum + item.totalAmount, 0)
  }

  const calculateACCharge = () => {
    return isAC ? calculateSubtotal() * 0.2 : 0
  }

  const calculateTotalBill = () => {
    const subtotal = calculateSubtotal()
    const acCharge = calculateACCharge()
    const discountAmount = (subtotal + acCharge) * (discount / 100)
    return subtotal + acCharge - discountAmount
  }

  const handlePayNow = () => {
    if (confirmedItems.length === 0) {
      toast.error('No items to bill')
      return
    }
    if (!selectedSubTable) {
      toast.error('Please select a sub-table')
      return
    }

    setShowPaymentModal(true)
  }

  const handleGenerateBill = () => {
    if (splitPayment) {
      const total = calculateTotalBill()
      const cashAmt = parseFloat(cashAmount) || 0
      const onlineAmt = parseFloat(onlineAmount) || 0
      if (Math.abs(cashAmt + onlineAmt - total) > 0.01) {
        toast.error(`Split payment total must equal bill total`)
        return
      }
    }

    const uniqueOrderIds = [...new Set(confirmedItems.map(item => item.orderId).filter(id => id && !id.startsWith('temp-')))]

    const bill = {
      billNumber: `BILL-${Date.now()}`,
      date: new Date().toISOString(),
      displayDate: new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }),
      tableNumber: selectedSubTable.tableNumber,
      customerName: 'Walk-in Customer',
      customerPhone: 'N/A',
      items: confirmedItems,
      orderIds: uniqueOrderIds,
      subtotal: calculateSubtotal(),
      isAC,
      acCharge: calculateACCharge(),
      discount,
      discountAmount: (calculateSubtotal() + calculateACCharge()) * (discount / 100),
      total: calculateTotalBill(),
      paymentMode: splitPayment ? 'split' : paymentMode,
      cashAmount: splitPayment ? parseFloat(cashAmount) : paymentMode === 'cash' ? calculateTotalBill() : 0,
      onlineAmount: splitPayment ? parseFloat(onlineAmount) : paymentMode === 'online' ? calculateTotalBill() : 0,
      comments,
    }

    setGeneratedBill(bill)
    setShowPaymentModal(false)

    // Automatically print bill
    setTimeout(() => {
      handlePrintBill(bill)
    }, 300)
  }

  // Direct print function for F4 key
  const handleDirectPrint = () => {
    if (!selectedSubTable) {
      toast.error('Please select a table first');
      return;
    }
    if (confirmedItems.length === 0) {
      toast.error('No items to print');
      return;
    }
    const bill = {
      billNumber: `BILL-${Date.now()}`,
      date: new Date().toISOString(),
      tableNumber: selectedSubTable.tableNumber,
      items: confirmedItems,
      subtotal: calculateSubtotal(),
      isAC,
      acCharge: calculateACCharge(),
      discount,
      discountAmount: (calculateSubtotal() + calculateACCharge()) * (discount / 100),
      total: calculateTotalBill(),
      paymentMode: splitPayment ? 'split' : paymentMode,
      cashAmount: splitPayment ? parseFloat(cashAmount) || 0 : paymentMode === 'cash' ? calculateTotalBill() : 0,
      onlineAmount: splitPayment ? parseFloat(onlineAmount) || 0 : paymentMode === 'online' ? calculateTotalBill() : 0,
      comments,
    };
    handlePrintBill(bill);
  };

  const handlePrintBill = (billData) => {
    const bill = billData || generatedBill;

    if (!bill) {
      toast.error('Please generate bill first');
      return;
    }

    const billWindow = window.open('', '_blank', 'width=302,height=600');

    if (!billWindow) {
      toast.error('Please allow popups to print bill');
      return;
    }

    const billContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Bill - ${bill.billNumber}</title>
      <meta charset="UTF-8">
      <style>
        @media print {
          @page {
            size: 80mm auto;
            margin: 0;
          }
          body {
            margin: 0;
            padding: 0;
          }
          * {
            -webkit-print-color-adjust: exact; /* Ensure dark text and backgrounds */
            print-color-adjust: exact;
          }
        }

        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        body {
          font-family: 'Courier New', Courier, monospace;
          font-size: 12px; /* Reduced for compactness, still legible */
          line-height: 1.3; /* Tight but readable */
          width: 80mm;
          margin: 0 auto;
          padding: 2mm; /* Minimal padding */
          background: white;
          color: #000; /* Black for maximum contrast */
          font-weight: 600; /* Bolder for clarity */
        }

        .header {
          text-align: center;
          border-bottom: 1px solid #000;
          padding-bottom: 4px;
          margin-bottom: 4px;
        }

        .header h1 {
          font-size: 18px; /* Reduced but prominent */
          font-weight: bold;
          margin: 0 0 2px 0;
        }

        .header .info {
          font-size: 10px; /* Smaller for compactness */
          margin: 1px 0;
          font-weight: 600;
        }

        .bill-info {
          margin-bottom: 4px;
          padding: 6px;
          border-bottom: 1px dashed #000;
          padding-bottom: 3px;
          font-size: 11px; /* Reduced */
          font-weight: 600;
        }

        .info-row {
          display: flex;
          justify-content: space-between;
          margin: 1px 0;
        }

        .label {
          font-weight: bold;
        }

        .table-info {
          text-align: center;
          background: #000;
          color: #fff;
          padding: 3px;
          margin: 4px 0;
          font-size: 14px; /* Reduced */
          font-weight: bold;
        }

        .items-header {
          border-top: 1px solid #000;
          border-bottom: 1px solid #000;
          padding: 8px;
          margin: 4px 0;
          font-weight: bold;
          font-size: 11px; /* Reduced */
          display: grid;
          grid-template-columns: 3fr 1fr 1fr 1.5fr;
          gap: 2px;
        }

        .items-header > div:not(:first-child) {
          text-align: right;
        }

        .item {
          padding: 8px;
          border-bottom: 1px dashed #000;
          font-size: 11px; /* Reduced */
          font-weight: 600;
        }

        .item-row {
          display: grid;
          grid-template-columns: 3fr 1fr 1fr 1.5fr;
          gap: 2px;
          align-items: start;
        }

        .item-name {
          font-weight: bold;
          word-break: break-word;
        }

        .item-qty, .item-price, .item-total {
          text-align: right;
          font-weight: bold;
        }

        .totals {
          margin-top: 6px;
          padding: 4px;
          border-top: 1px solid #000;
          font-size: 12px; /* Reduced */
          font-weight: 600;
        }

        .total-row {
          display: flex;
          justify-content: space-between;
          padding: 2px 0;
        }

        .total-row.grand {
          border-top: 1px solid #000;
          border-bottom: 1px solid #000;
          padding: 4px;
          margin-top: 3px;
          font-size: 13px; /* Reduced */
          font-weight: bold;
        }


        .payment-title {
          font-weight: bold;
          margin-bottom: 3px;
          text-align: center;
          font-size: 12px; /* Reduced */
        }

        .payment-row {
          display: flex;
          justify-content: space-between;
          margin: 1px 0;
        }

        .footer {
          text-align: center;
          border-top: 1px dashed #000;
          padding-top: 6px;
          margin-top: 6px;
          font-size: 11px; /* Reduced */
          font-weight: 600;
        }

        .footer-thanks {
          font-weight: bold;
          margin-bottom: 2px;
          font-size: 12px; /* Reduced */
        }

        .cut-line {
          text-align: center;
          margin: 6px 0;
          font-size: 18px; /* Reduced */
          letter-spacing: 2px;
          font-weight: bold;
        }

        .ac-badge {
          display: inline-block;
          background: #000;
          color: #fff;
          padding: 2px 5px;
          font-size: 10px; /* Reduced */
          font-weight: bold;
          border-radius: 2px;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>HOTEL MAYUR PURE VEG</h1>
        <div class="info">Ambethan Chowk, Chakan, Namdev Nagar, Pune-410501</div>
        <div class="info">Phone: +91 9766074212</div>
      </div>
      
      <div class="table-info">
        TABLE ${bill.tableNumber} ${bill.isAC ? '<span class="ac-badge">AC</span>' : ''}
      </div>
      <div class="bill-info">
        <div class="info-row">
          <span class="label">Bill No:</span>
          <span>${bill.billNumber.slice(-10)}</span>
        </div>
        <div class="info-row">
          <span class="label">Date:</span>
          <span>${new Date(bill.date).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit' })}</span>
        </div>
        <div class="info-row">
          <span class="label">Time:</span>
          <span>${new Date(bill.date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}</span>
        </div>
      </div>
      <div class="items-header">
        <div>ITEM</div>
        <div>QTY</div>
        <div>RATE</div>
        <div>AMT</div>
      </div>
      ${bill.items.map((item, index) => `
        <div class="item">
          <div class="item-row">
            <div class="item-name">${index + 1}. ${item.itemName}</div>
            <div class="item-qty">${item.quantity}</div>
            <div class="item-price">${item.rate.toFixed(0)}</div>
            <div class="item-total">${(item.rate * item.quantity).toFixed(2)}</div>
          </div>
        </div>
      `).join('')}
      <div class="totals">
        <div class="total-row grand">
          <span>TOTAL:</span>
          <span>Rs. ${bill.total.toFixed(2)}</span>
        </div>
      </div>
      <div class="footer">
        <div class="footer-thanks">THANK YOU!</div>
        <div>VISIT AGAIN</div>
      </div>
    </body>
    </html>
  `;

    billWindow.document.write(billContent);
    billWindow.document.close();

    setTimeout(() => {
      billWindow.focus();
      billWindow.print();
      setTimeout(() => {
        billWindow.close();
      }, 100);
    }, 250);

    toast.success('🖨️ Bill sent to printer!');
  };
  const handleCompleteBilling = async () => {
    if (!generatedBill) return

    try {
      setProcessing(true)

      const orderIdsToProcess = [...new Set(confirmedItems.map(item => item.orderId).filter(id => id && !id.startsWith('temp-')))]

      if (orderIdsToProcess.length === 0) {
        toast.error('No valid orders found')
        setProcessing(false)
        return
      }

      let finalOrderId = orderIdsToProcess[0]

      if (orderIdsToProcess.length > 1) {
        const allOrdersToMerge = orders.filter(o => orderIdsToProcess.includes(o._id))
        const consolidatedItems = allOrdersToMerge.flatMap(order => order.items)

        const updateResponse = await adminFetch(`/api/orders/${orderIdsToProcess[0]}`, {
          method: 'PUT',
          body: JSON.stringify({ items: consolidatedItems })
        })

        const updateResult = await updateResponse.json()
        if (!updateResult.success) {
          toast.error('Failed to consolidate orders')
          setProcessing(false)
          return
        }

        for (let i = 1; i < orderIdsToProcess.length; i++) {
          await adminFetch(`/api/orders/${orderIdsToProcess[i]}`, {
            method: 'DELETE'
          })
        }
      }

      const completeResponse = await adminFetch('/api/orders/bulk-complete', {
        method: 'PUT',
        body: JSON.stringify({
          orderIds: [finalOrderId],
          status: 'completed',
          paymentMode: generatedBill.paymentMode,
          cashAmount: generatedBill.cashAmount,
          onlineAmount: generatedBill.onlineAmount,
          discount: generatedBill.discount,
          discountAmount: generatedBill.discountAmount,
          isAC: generatedBill.isAC,
          acCharge: generatedBill.acCharge,
          subtotal: generatedBill.subtotal,
          total: generatedBill.total,
          comments: generatedBill.comments
        }),
      })

      const completeResult = await completeResponse.json()
      if (!completeResult.success) {
        toast.error('Failed to complete order')
        setProcessing(false)
        return
      }

      if (selectedTable?._id) {
        const sessionResponse = await adminFetch(`/api/tables/${selectedTable._id}/clear-session`, {
          method: 'POST',
        })
        const sessionResult = await sessionResponse.json()
        if (!sessionResult.success) {
          console.error('Failed to clear session:', sessionResult.error)
        }
      }

      const billResponse = await adminFetch('/api/bills', {
        method: 'POST',
        body: JSON.stringify({
          ...generatedBill,
          items: generatedBill.items.map(item => ({
            ...item,
            name: item.itemName, // Ensure name is set (schema expects name)
            price: item.rate,    // Map rate to price (schema expects price)
            id: item.itemId || item.id // Ensure id is present
          })),
          orders: [finalOrderId],
          tableId: selectedTable?._id
        }),
      })



      const billResult = await billResponse.json()

      if (!billResult.success) {
        toast.error('Payment recorded but failed to create Bill record: ' + (billResult.error || 'Unknown error'))
        console.error('Bill creation failed:', billResult)
        // We don't return here, we still show success for payment, but warn about bill
      }

      setProcessing(false)
      toast.success('✅ Payment completed!')

      setShowBilling(false)
      setConfirmedItems([])
      setGeneratedBill(null)
      setDiscount(0)
      setComments('')
      setCashAmount('')
      setOnlineAmount('')
      setSplitPayment(false)
      setIsAC(false)
      setPaymentMode('cash')
      setSelectedPaidOrder(null)
      setSelectedUnpaidOrder(null)

      await fetchData()

    } catch (error) {
      console.error('Error completing billing:', error)
      toast.error('Failed to complete billing process')
      setProcessing(false)
    }
  }

  const calculateTotals = () => {
    const allItems = [...confirmedItems, ...pendingItems]
    const subtotal = allItems.reduce((sum, item) => sum + item.totalAmount, 0)
    const ac = isAC ? subtotal * 0.2 : 0
    const gross = subtotal + ac

    return { subtotal, ac, gross }
  }
  const handleCancelBill = async () => {
    if (!selectedSubTable) {
      toast.error('No table selected');
      return;
    }

    const subTableOrders = orders.filter(
      (order) =>
        String(order.tableNumber) === String(selectedSubTable.tableNumber) &&
        ['pending', 'confirmed', 'preparing', 'ready', 'served'].includes(order.status)
    );

    if (subTableOrders.length === 0) {
      toast.error('No active orders to cancel');
      return;
    }

    if (!confirm(`Are you sure you want to cancel ${subTableOrders.length} order(s) for Table ${selectedSubTable.tableNumber}?`)) {
      return;
    }

    try {
      setProcessing(true);

      const orderIds = subTableOrders.map((order) => order._id);
      const response = await adminFetch('/api/orders/bulk-delete', {
        method: 'DELETE',
        body: JSON.stringify({ orderIds }),
      });

      const result = await response.json();

      if (result.success) {
        toast.success(`Cancelled ${result.data.deletedCount} order(s) for Table ${selectedSubTable.tableNumber}`);
        setShowBilling(false);
        setGeneratedBill(null);
        setShowPaymentModal(false);
        setConfirmedItems([]);
        setPendingItems([]);
        setSelectedPaidOrder(null);
        setSelectedUnpaidOrder(null);
        await fetchData(true);
      } else {
        toast.error(result.error || 'Failed to cancel orders');
      }
    } catch (error) {
      console.error('Error cancelling orders:', error);
      toast.error('Failed to cancel orders');
    } finally {
      setProcessing(false);
    }
  };

  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if (e.key === 'F1') {
        e.preventDefault();
        handlePrintKOT();
        return;
      }
      if (e.key === 'F9') {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }
      if (e.key === 'F4') {
        e.preventDefault();
        handleDirectPrint();
        return;
      }
      if (e.key === 'F5') {
        e.preventDefault();
        handlePayNow();
        return;
      }
      if (e.key === 'F8') {
        e.preventDefault();
        handleCancelBill(); // Call the new function
        return;
      }
      if (e.key === 'Escape') {
        if (generatedBill) {
          setGeneratedBill(null);
        } else if (showPaymentModal) {
          setShowPaymentModal(false);
        } else if (showBilling) {
          setShowBilling(false);
        } else {
          setSelectedTable(null);
          setSelectedSubTable(null);
          setPendingItems([]);
          setConfirmedItems([]);
        }
        return;
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [
    showBilling,
    confirmedItems,
    selectedSubTable,
    generatedBill,
    showPaymentModal,
    isAC,
    discount,
    paymentMode,
    splitPayment,
    cashAmount,
    onlineAmount,
    comments,
    orders, // Add orders to dependencies to ensure latest state
  ]);
  const totals = calculateTotals()
  const todayPaidOrders = getTodayPaidOrders()
  const todayUnpaidOrders = getTodayUnpaidOrders()
  const dailyCollection = calculateDailyCollection()
  const allOccupiedTables = getAllOccupiedTables() // NEW

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-700">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      <AdminSidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />

      <div className={`flex-1 flex flex-col transition-all duration-300 ${sidebarOpen ? 'lg:ml-64' : 'lg:ml-20'}`}>
        {/* Top Table Bar */}
        <div className="bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 border-b-2 border-gray-300 flex-shrink-0 shadow-sm">
          <div className="overflow-x-auto">
            <div className="flex min-w-max">
              {tables.map((table) => {
                const isActive = selectedTable?._id === table._id
                const hasOrders = orders.some(o =>
                  String(o.tableNumber).startsWith(String(table.tableNumber)) &&
                  ['pending', 'confirmed', 'preparing', 'ready', 'served'].includes(o.status)
                )
                const customerCount = customersPerTable[String(table.tableNumber)] || 0
                const displayColor = table.tableNumber === 23 ? 'text-red-600' :
                  table.tableNumber === 32 ? 'text-blue-600' : 'text-gray-800'

                return (
                  <button
                    key={table._id}
                    onClick={() => handleTableClick(table)}
                    className={`relative flex-shrink-0 w-12 h-10 border-r border-gray-300 flex items-center justify-center font-bold text-sm transition-all ${isActive
                      ? 'bg-blue-500 text-white scale-110 shadow-lg'
                      : hasOrders
                        ? 'bg-red-500 text-white hover:bg-red-600'
                        : 'bg-white text-gray-700 hover:bg-gray-100'
                      } ${!isActive && !hasOrders ? displayColor : ''}`}
                  >
                    {table.tableNumber}
                    {customerCount > 1 && (
                      <span className="absolute -top-1 -right-1 text-[10px] bg-yellow-500 text-white rounded-full w-4 h-4 flex items-center justify-center font-bold">
                        {customerCount}
                      </span>
                    )}
                  </button>
                )
              })}
              <button
                onClick={handleParcelClick}
                className={`relative flex-shrink-0 w-20 h-10 border-l border-gray-300 flex items-center justify-center text-[10px] font-bold transition-all ${isParcelMode
                  ? 'bg-blue-500 text-white scale-110 shadow-lg'
                  : orders.some(o => String(o.tableNumber) === 'PARCEL' && ['pending', 'confirmed', 'preparing', 'ready', 'served'].includes(o.status))
                    ? 'bg-red-500 text-white hover:bg-red-600'
                    : 'bg-white text-red-600 hover:bg-gray-100'
                  }`}
              >
                Parcel
                {orders.filter(o => String(o.tableNumber) === 'PARCEL' && ['pending', 'confirmed', 'preparing', 'ready', 'served'].includes(o.status)).length > 0 && (
                  <span className="absolute -top-1 -right-1 text-[10px] bg-yellow-500 text-white rounded-full w-4 h-4 flex items-center justify-center font-bold">
                    {orders.filter(o => String(o.tableNumber) === 'PARCEL' && ['pending', 'confirmed', 'preparing', 'ready', 'served'].includes(o.status)).length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-hidden p-2">
          {selectedTable && selectedSubTable ? (
            <div className="h-full flex flex-col bg-white border border-gray-300 rounded shadow">
              {/* Header - keeping existing */}
              <div className="bg-gradient-to-r from-yellow-100 to-yellow-200 border-b border-gray-300 p-2 flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800">SALES DETAILS</h2>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-600">
                    {new Date().toLocaleDateString('en-GB')} {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className="text-2xl font-bold text-red-600">{totals.gross.toFixed(1)}</span>
                </div>
              </div>

              {/* Info Bar - keeping existing */}
              <div className="bg-gray-50 border-b border-gray-300 p-2 grid grid-cols-6 gap-2 text-xs">
                <div className="flex items-center gap-1">
                  <span className="font-semibold text-gray-700">TABLE NO</span>
                  <select
                    value={selectedSubTable?.id || ''}
                    onChange={(e) => {
                      const subTable = subTables.find(s => s.id === e.target.value)
                      setSelectedSubTable(subTable)
                      loadSubTableOrders(subTable)
                      setPendingItems([])
                      setShowBilling(false)
                    }}
                    className="bg-white border border-gray-400 px-2 py-1 rounded text-blue-700 font-bold focus:outline-none focus:border-blue-500"
                  >
                    {subTables.map(sub => (
                      <option key={sub.id} value={sub.id}>
                        {sub.tableNumber}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1">
                  <span className="font-semibold text-gray-700">BILL No.</span>
                  <span className="bg-white border border-gray-400 px-2 py-1 rounded text-gray-800">
                    {selectedPaidOrder ? selectedPaidOrder.orderNumber : selectedUnpaidOrder ? selectedUnpaidOrder.orderNumber : (confirmedItems[0]?.orderId?.slice(-5) || '43413')}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <span className="font-semibold text-gray-700">TN TIME</span>
                  <span className="bg-white border border-gray-400 px-2 py-1 rounded text-gray-800">
                    {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <span className="font-semibold text-gray-700">BILL DATE</span>
                  <span className="bg-yellow-100 border border-gray-400 px-2 py-1 rounded text-gray-800">
                    {new Date().toLocaleDateString('en-GB').replace(/\//g, '-')}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      if (!selectedSubTable || confirmedItems.length === 0) {
                        toast.error('Select a table with orders to shift');
                        return;
                      }
                      const filteredOrders = orders.filter( // Use a different variable name
                        (o) =>
                          String(o.tableNumber) === String(selectedSubTable.tableNumber) &&
                          ['pending', 'confirmed', 'preparing', 'ready', 'served'].includes(o.status)
                      );
                      if (filteredOrders.length === 0) {
                        toast.error('No active orders found to shift');
                        return;
                      }
                      setOrdersToShift(filteredOrders);
                      setShowShiftModal(true);
                    }}
                    className={`bg-yellow-100 border border-gray-400 px-2 py-1 rounded text-yellow-700 font-semibold text-xs transition-all ${!selectedSubTable || confirmedItems.length === 0
                      ? 'opacity-50 cursor-not-allowed'
                      : 'hover:bg-yellow-200'
                      }`}
                    disabled={!selectedSubTable || confirmedItems.length === 0}
                  >
                    MERGE / SHIFT
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setShowDailyCollection(!showDailyCollection)}
                    className="bg-blue-100 hover:bg-blue-200 border border-blue-400 px-2 py-1 rounded text-blue-700 font-semibold text-xs transition-all flex items-center gap-1"
                  >
                    {showDailyCollection ? '👁️ Hide' : '👁️‍🗨️ Show'} Collection
                  </button>
                </div>
              </div>

              {/* Main Content Area */}
              <div className="flex-1 flex gap-2 p-2 overflow-hidden">
                <div className="flex-1 flex flex-col gap-2">
                  {/* Search Row - keeping existing full section */}
                  <div className="bg-gray-50 border border-gray-300 p-2 rounded flex items-center gap-4">
                    <label className="font-semibold text-gray-700 text-sm">Search ( F9 )</label>
                    <div className="relative flex-1">
                      <input
                        ref={searchInputRef}
                        type="text"
                        value={searchQuery}
                        onChange={handleSearch}
                        onKeyDown={handleSearchKeyDown}
                        className="w-full bg-white border border-gray-400 px-3 py-1 rounded focus:outline-none focus:border-blue-500"
                        placeholder="Search items..."
                        autoFocus
                        disabled={!!selectedPaidOrder || !!selectedUnpaidOrder}
                      />
                      {searchResults.length > 0 && !selectedPaidOrder && !selectedUnpaidOrder && (
                        <div className="absolute z-50 w-full bg-white border border-gray-400 mt-1 max-h-60 overflow-y-auto shadow-lg">
                          {searchResults.map((item, idx) => (
                            <div
                              key={item._id}
                              onClick={() => addItemToSubRow(item)}
                              className={`p-2 cursor-pointer border-b border-gray-200 hover:bg-blue-50 ${idx === selectedSearchIndex ? 'bg-blue-100 font-semibold' : ''
                                }`}
                            >
                              <div className="flex justify-between">
                                <span className="font-semibold">{item.name}</span>
                                <span className="text-green-600 font-bold">₹{item.price}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => setIsAC(true)}
                        className={`px-3 py-1 border rounded font-semibold text-sm ${isAC
                          ? 'bg-blue-500 border-blue-600 text-white'
                          : 'bg-white border-gray-400 text-gray-700 hover:bg-gray-100'
                          }`}
                        disabled={!!selectedPaidOrder || !!selectedUnpaidOrder}
                      >
                        AC (20%)
                      </button>
                      <button
                        onClick={() => setIsAC(false)}
                        className={`px-3 py-1 border rounded font-semibold text-sm ${!isAC
                          ? 'bg-blue-500 border-blue-600 text-white'
                          : 'bg-white border-gray-400 text-gray-700 hover:bg-gray-100'
                          }`}
                        disabled={!!selectedPaidOrder || !!selectedUnpaidOrder}
                      >
                        NON-AC
                      </button>
                    </div>
                  </div>

                  {/* Order Table - keeping existing full section */}
                  <div className="flex-1 bg-white border border-gray-300 rounded overflow-hidden flex flex-col">
                    <div className="overflow-y-auto flex-1">
                      <table className="w-full text-xs">
                        <thead className="bg-gray-200 text-gray-800 sticky top-0">
                          <tr>
                            <th className="border-r border-gray-300 p-2 text-left w-20">ItemCode</th>
                            <th className="border-r border-gray-300 p-2 text-left">Item Name</th>
                            <th className="border-r border-gray-300 p-2 text-left w-32">Note</th>
                            <th className="border-r border-gray-300 p-2 text-center w-20">Q&apos;ty</th>
                            <th className="border-r border-gray-300 p-2 text-right w-24">Rate</th>
                            <th className="border-r border-gray-300 p-2 text-right w-24">Amount</th>
                            {!selectedPaidOrder && !selectedUnpaidOrder && (
                              <th className="p-2 text-center w-16">Note</th>
                            )}
                          </tr>
                        </thead>
                        <tbody>
                          {confirmedItems.map((item, idx) => (
                            <tr key={`confirmed-${idx}`} className={`border-b border-gray-200 ${selectedPaidOrder ? 'bg-green-50' : selectedUnpaidOrder ? 'bg-orange-50' : 'hover:bg-gray-50'}`}>
                              <td className="border-r border-gray-200 p-2">{item.itemCode}</td>
                              <td className="border-r border-gray-200 p-2 font-semibold">{item.itemName}</td>
                              <td className="border-r border-gray-200 p-2 text-[10px] text-gray-600">{item.note}</td>
                              <td className="border-r border-gray-200 p-2">
                                {!selectedPaidOrder && !selectedUnpaidOrder ? (
                                  <input
                                    type="number"
                                    min="1"
                                    value={item.quantity}
                                    onChange={(e) => handleUpdateConfirmedQuantity(item.orderId, item.itemId, parseInt(e.target.value) || 1)}
                                    className="w-full bg-white border border-gray-300 px-1 py-0.5 text-center rounded focus:outline-none focus:border-blue-500"
                                  />
                                ) : (
                                  <span className="w-full block text-center">{item.quantity}</span>
                                )}
                              </td>
                              <td className="border-r border-gray-200 p-2 text-right">{item.rate}</td>
                              <td className="border-r border-gray-200 p-2 text-right font-semibold">{item.totalAmount}</td>
                              {!selectedPaidOrder && !selectedUnpaidOrder && (
                                <td className="p-2 text-center">
                                  <button
                                    onClick={() => handleDeleteConfirmedItem(item.orderId, item.itemId)}
                                    className="text-red-500 hover:text-red-700 font-bold"
                                    title="Delete"
                                  >
                                    ✕
                                  </button>
                                </td>
                              )}
                            </tr>
                          ))}

                          {!selectedPaidOrder && !selectedUnpaidOrder && pendingItems.map((item, idx) => (
                            <tr key={`pending-${idx}`} className="border-b-2 border-blue-400 bg-blue-50">
                              <td className="border-r border-blue-200 p-2">{item.itemCode}</td>
                              <td className="border-r border-blue-200 p-2 font-bold text-blue-700">{item.itemName}</td>
                              <td className="border-r border-blue-200 p-2">
                                <input
                                  ref={el => noteInputRefs.current[idx] = el}
                                  type="text"
                                  value={item.note}
                                  onChange={(e) => handleNoteChange(idx, e.target.value)}
                                  onKeyDown={(e) => handleNoteKeyDown(e, idx)}
                                  className="w-full bg-white border border-blue-400 px-1 py-0.5 text-[10px] rounded focus:outline-none focus:border-blue-600"
                                  placeholder="Add note..."
                                />
                              </td>
                              <td className="border-r border-blue-200 p-2">
                                <input
                                  ref={el => qtyInputRefs.current[idx] = el}
                                  type="number"
                                  min="1"
                                  value={item.quantity}
                                  onChange={(e) => handleQuantityChange(idx, e.target.value)}
                                  onKeyDown={(e) => handleQuantityKeyDown(e, idx)}
                                  className="w-full bg-white border border-blue-400 px-1 py-0.5 text-center rounded focus:outline-none focus:border-blue-600"
                                />
                              </td>
                              <td className="border-r border-blue-200 p-2 text-right font-semibold">{item.rate}</td>
                              <td className="border-r border-blue-200 p-2 text-right font-bold text-blue-700">{item.totalAmount}</td>
                              <td className="p-2 text-center">
                                <button
                                  onClick={() => handleDeletePendingItem(idx)}
                                  className="text-red-500 hover:text-red-700 font-bold"
                                  title="Delete"
                                >
                                  ✕
                                </button>
                              </td>
                            </tr>
                          ))}

                          {confirmedItems.length === 0 && pendingItems.length === 0 && (
                            <tr>
                              <td colSpan="7" className="p-8 text-center text-gray-500">
                                <div className="text-sm">Press F9 to search and add items</div>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Totals Bar - keeping existing */}
                  <div className="bg-gray-50 border border-gray-300 rounded p-2 flex justify-between items-center">
                    <div className="flex gap-4 items-center">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-700">Total Amount</span>
                        <span className="bg-white border border-blue-500 px-3 py-1 rounded font-bold text-blue-700">
                          {totals.subtotal.toFixed(0)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-700">AC Charge(20%)</span>
                        <span className="bg-white border border-blue-500 px-3 py-1 rounded font-bold text-blue-700">
                          {totals.ac.toFixed(0)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-700">Gross Total</span>
                        <span className="bg-white border border-blue-500 px-3 py-1 rounded font-bold text-blue-700">
                          {totals.gross.toFixed(0)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons - keeping existing */}
                  {!selectedUnpaidOrder && (
                    <div className="grid grid-cols-4 gap-2">
                      <button
                        onClick={handlePrintKOT}
                        className="bg-gradient-to-br from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white font-bold py-2 rounded border-2 border-purple-700 shadow-lg hover:shadow-xl transition-all"
                      >
                        <div className="text-xs">KOT (F1)</div>
                      </button>
                      <button
                        onClick={handleDirectPrint}
                        className="bg-gradient-to-br from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 text-white font-bold py-2 rounded border-2 border-yellow-700 shadow-lg hover:shadow-xl transition-all"
                      >
                        <div className="text-xs">PRINT (F4)</div>
                      </button>
                      <button
                        onClick={handlePayNow}
                        className="bg-gradient-to-br from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-bold py-2 rounded border-2 border-green-700 shadow-lg hover:shadow-xl transition-all"
                      >
                        <div className="text-xs">PAY NOW (F5)</div>
                      </button>
                      <button
                        onClick={handleCancelBill}
                        className="bg-gradient-to-br from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-bold py-2 rounded border-2 border-red-700 shadow-lg hover:shadow-xl transition-all"
                      >
                        <div className="text-xs">CANCEL BILL (F8)</div>
                      </button>
                      <button
                        onClick={() => {
                          setSelectedTable(null)
                          setSelectedSubTable(null)
                          setPendingItems([])
                          setConfirmedItems([])
                          setShowBilling(false)
                          setSelectedPaidOrder(null)
                          setSelectedUnpaidOrder(null)
                        }}
                        className="col-span-4 bg-gradient-to-br from-slate-500 to-slate-600 hover:from-slate-600 hover:to-slate-700 text-white font-bold py-2 rounded border-2 border-slate-700 shadow-lg hover:shadow-xl transition-all"
                      >
                        <span className="text-sm">CLOSE (ESC)</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Right Side Panels - 3 Columns */}
                <div className="w-96 grid grid-cols-3 gap-2 h-full max-h-[calc(100vh-250px)]">
                  {/* UPDATED: RUNNING Column - Show ALL occupied tables */}
                  <div className="bg-blue-50 border-2 border-blue-500 rounded p-2 flex flex-col min-h-0">
                    <div className="text-center mb-2">
                      <h3 className="font-bold text-sm text-blue-700">RUNNING</h3>
                      <div className="text-[10px] text-blue-600">{allOccupiedTables.length}</div>
                    </div>
                    <div className="space-y-1 overflow-y-auto flex-1">
                      {allOccupiedTables.map(tableNum => (
                        <button
                          key={tableNum}
                          onClick={() => {
                            if (tableNum === 'PARCEL') {
                              handleParcelClick()
                            } else {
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
                            }
                          }}
                          className={`w-full flex items-center justify-center p-1.5 rounded border text-xs ${selectedSubTable?.tableNumber === tableNum
                            ? 'bg-blue-500 border-blue-600 text-white font-bold'
                            : 'bg-white border-blue-300 text-blue-600 hover:bg-blue-50'
                            }`}
                        >
                          <span className="font-bold">{tableNum}</span>
                        </button>
                      ))}
                      {allOccupiedTables.length === 0 && (
                        <div className="text-[10px] text-center text-gray-500 py-4">No running orders</div>
                      )}
                    </div>
                  </div>

                  {/* UNPAID Column - keeping existing */}
                  <div className="bg-orange-50 border-2 border-orange-500 rounded p-2 flex flex-col min-h-0">
                    <div className="text-center mb-2">
                      <h3 className="font-bold text-sm text-orange-700">UNPAID</h3>
                      <div className="text-[10px] text-orange-600">{todayUnpaidOrders.length}</div>
                    </div>
                    <div className="space-y-1 overflow-y-auto flex-1">
                      {todayUnpaidOrders.map(order => {
                        const orderTotal = order.total || order.items.reduce((sum, item) => sum + (item.price * item.quantity), 0)

                        return (
                          <button
                            key={order._id}
                            onClick={() => handleUnpaidOrderClick(order)}
                            className={`w-full flex flex-col items-center p-1.5 rounded border text-xs ${selectedUnpaidOrder?._id === order._id
                              ? 'bg-orange-500 border-orange-600 text-white font-bold'
                              : 'bg-white border-orange-300 text-orange-700 hover:bg-orange-100'
                              }`}
                          >
                            <span className="font-bold">{order.tableNumber || 'N/A'}</span>
                            <span className="text-[10px]">₹{orderTotal.toFixed(1)}</span>
                          </button>
                        )
                      })}
                      {todayUnpaidOrders.length === 0 && (
                        <div className="text-[10px] text-center text-gray-500 py-4">No unpaid orders</div>
                      )}
                    </div>
                  </div>

                  {/* PAID Column - keeping existing */}
                  <div className="bg-green-50 border-2 border-green-500 rounded p-2 flex flex-col min-h-0">
                    <div className="text-center mb-2">
                      <h3 className="font-bold text-sm text-green-700">PAID</h3>
                      <div className="text-[10px] text-green-600">{todayPaidOrders.length}</div>
                    </div>
                    <div className="space-y-1 overflow-y-auto flex-1">
                      {todayPaidOrders.map(order => {
                        const orderTotal = order.total || order.items.reduce((sum, item) => sum + (item.price * item.quantity), 0)

                        return (
                          <button
                            key={order._id}
                            onClick={() => handlePaidOrderClick(order)}
                            className={`w-full flex flex-col items-center p-1.5 rounded border text-xs ${selectedPaidOrder?._id === order._id
                              ? 'bg-green-500 border-green-600 text-white font-bold'
                              : 'bg-white border-green-300 text-green-700 hover:bg-green-100'
                              }`}
                          >
                            <span className="font-bold">{order.tableNumber || 'N/A'}</span>
                            <span className="text-[10px]">₹{orderTotal.toFixed(1)}</span>
                          </button>
                        )
                      })}
                      {todayPaidOrders.length === 0 && (
                        <div className="text-[10px] text-center text-gray-500 py-4">No paid orders</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Daily Collection Footer - keeping existing */}
              {showDailyCollection && (
                <div className="bg-blue-50 border-t-2 border-blue-500 p-2">
                  <div className="text-xs text-center text-gray-700 font-semibold mb-2">Daily Collection</div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="bg-white border border-gray-300 rounded p-2 text-center">
                      <div className="font-semibold text-gray-700 mb-1">Cash</div>
                      <div className="text-green-700 font-bold">{dailyCollection.cash.toFixed(1)}</div>
                    </div>
                    <div className="bg-white border border-gray-300 rounded p-2 text-center">
                      <div className="font-semibold text-gray-700 mb-1">Credit</div>
                      <div className="text-blue-700 font-bold">{dailyCollection.credit.toFixed(1)}</div>
                    </div>
                    <div className="bg-white border border-gray-300 rounded p-2 text-center">
                      <div className="font-semibold text-gray-700 mb-1">Total</div>
                      <div className="text-orange-700 font-bold">{dailyCollection.total.toFixed(1)}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="h-full flex items-center justify-center bg-white border border-gray-300 rounded">
              <div className="text-center">
                <p className="text-gray-500 text-lg mb-2">Select a table to start</p>
                <p className="text-gray-400 text-sm">Choose a table from the top bar</p>
              </div>
            </div>
          )}
        </div>

        {/* Payment Modal - keeping existing full section */}
        {showPaymentModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-2xl max-w-md w-full">
              <div className="p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Payment Details</h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Payment Mode</label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        onClick={() => {
                          setSplitPayment(false)
                          setPaymentMode('cash')
                        }}
                        className={`px-4 py-2 rounded font-semibold transition-all ${!splitPayment && paymentMode === 'cash'
                          ? 'bg-green-500 text-white'
                          : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                          }`}
                      >
                        💵 Cash
                      </button>
                      <button
                        onClick={() => {
                          setSplitPayment(false)
                          setPaymentMode('online')
                        }}
                        className={`px-4 py-2 rounded font-semibold transition-all ${!splitPayment && paymentMode === 'online'
                          ? 'bg-blue-500 text-white'
                          : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                          }`}
                      >
                        💳 Online
                      </button>
                      <button
                        onClick={() => setSplitPayment(true)}
                        className={`px-4 py-2 rounded font-semibold transition-all ${splitPayment
                          ? 'bg-purple-500 text-white'
                          : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                          }`}
                      >
                        🔀 Split
                      </button>
                    </div>
                  </div>

                  {splitPayment && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Cash Amount</label>
                        <input
                          type="number"
                          value={cashAmount}
                          onChange={(e) => setCashAmount(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:border-blue-500"
                          placeholder="0.00"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Online Amount</label>
                        <input
                          type="number"
                          value={onlineAmount}
                          onChange={(e) => setOnlineAmount(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:border-blue-500"
                          placeholder="0.00"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Discount (%)</label>
                    <input
                      type="number"
                      value={discount}
                      onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                      min="0"
                      max="100"
                      className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Comments</label>
                    <textarea
                      value={comments}
                      onChange={(e) => setComments(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:border-blue-500"
                      rows="3"
                      placeholder="Any notes..."
                    />
                  </div>

                  <div className="bg-gray-50 p-4 rounded border border-gray-300">
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total Amount:</span>
                      <span className="text-green-600">₹{calculateTotalBill().toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={handleGenerateBill}
                      className="px-6 py-3 bg-green-500 text-white rounded font-bold hover:bg-green-600 transition-all shadow-lg"
                    >
                      Generate Bill
                    </button>
                    <button
                      onClick={() => setShowPaymentModal(false)}
                      className="px-6 py-3 bg-gray-300 text-gray-800 rounded font-bold hover:bg-gray-400 transition-all"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bill Preview Modal - keeping existing full section */}
        {generatedBill && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">Bill Preview</h2>

                <div className="bg-gray-50 border border-gray-300 rounded p-4 mb-4">
                  <div className="text-center mb-4">
                    <h3 className="text-lg font-bold">HOTEL MAYUR</h3>
                    <p className="text-xs">Address Line 1, City, State</p>
                    <p className="text-xs">GST: 27XXXXXXX</p>
                  </div>

                  <div className="border-t border-gray-300 pt-2 mb-2">
                    <div className="flex justify-between text-sm">
                      <span>Bill No:</span>
                      <span>{generatedBill.billNumber.slice(-10)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Table:</span>
                      <span className="font-bold">{generatedBill.tableNumber}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Date:</span>
                      <span>{new Date(generatedBill.date).toLocaleDateString('en-GB')}</span>
                    </div>
                  </div>

                  <div className="border-t border-gray-300 pt-2">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-300">
                          <th className="text-left py-1">Item</th>
                          <th className="text-center py-1">Qty</th>
                          <th className="text-right py-1">Price</th>
                          <th className="text-right py-1">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {generatedBill.items.map((item, idx) => (
                          <tr key={idx} className="border-b border-gray-200">
                            <td className="py-1">{item.itemName}</td>
                            <td className="text-center py-1">{item.quantity}</td>
                            <td className="text-right py-1">₹{item.rate}</td>
                            <td className="text-right py-1 font-semibold">₹{item.totalAmount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="border-t-2 border-gray-300 pt-2 mt-2">
                    <div className="flex justify-between text-sm">
                      <span>Subtotal:</span>
                      <span>₹{generatedBill.subtotal.toFixed(2)}</span>
                    </div>
                    {generatedBill.isAC && (
                      <div className="flex justify-between text-sm">
                        <span>AC Charge (20%):</span>
                        <span>₹{generatedBill.acCharge.toFixed(2)}</span>
                      </div>
                    )}
                    {generatedBill.discount > 0 && (
                      <div className="flex justify-between text-sm">
                        <span>Discount ({generatedBill.discount}%):</span>
                        <span>-₹{generatedBill.discountAmount.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-lg font-bold mt-2 pt-2 border-t-2 border-gray-300">
                      <span>TOTAL:</span>
                      <span>₹{generatedBill.total.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="mt-4 bg-blue-50 p-2 rounded">
                    <div className="font-semibold text-sm mb-1">Payment Mode:</div>
                    {generatedBill.paymentMode === 'split' ? (
                      <>
                        <div className="flex justify-between text-sm">
                          <span>Cash:</span>
                          <span>₹{generatedBill.cashAmount.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span>Online:</span>
                          <span>₹{generatedBill.onlineAmount.toFixed(2)}</span>
                        </div>
                      </>
                    ) : (
                      <div className="text-sm">{generatedBill.paymentMode === 'cash' ? 'Cash' : 'Online'}</div>
                    )}
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => handlePrintBill(generatedBill)}
                    className="flex-1 px-6 py-3 bg-yellow-500 text-white rounded font-bold hover:bg-yellow-600 transition-all shadow-lg"
                  >
                    🖨️ Print
                  </button>
                  <button
                    onClick={handleCompleteBilling}
                    disabled={processing}
                    className="flex-1 px-6 py-3 bg-green-500 text-white rounded font-bold hover:bg-green-600 transition-all shadow-lg disabled:bg-gray-300"
                  >
                    {processing ? 'Processing...' : '✓ Complete Payment'}
                  </button>
                  <button
                    onClick={() => setGeneratedBill(null)}
                    className="px-6 py-3 bg-gray-300 text-gray-800 rounded font-bold hover:bg-gray-400 transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        {showShiftModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-2xl max-w-md w-full">
              <div className="p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Shift Order</h2>
                <p className="text-sm text-gray-700 mb-4">
                  Select a new table to shift {ordersToShift.length} order(s) from Table{' '}
                  {selectedSubTable?.tableNumber}. If the table is occupied, the order will be assigned to a sub-table.
                </p>
                <div className="grid grid-cols-3 gap-2 max-h-60 overflow-y-auto mb-4">
                  {tables
                    .filter((table) => String(table.tableNumber) !== String(selectedSubTable?.tableNumber))
                    .map((table) => (
                      <button
                        key={table._id}
                        onClick={() => handleShiftOrder(table)}
                        className={`px-4 py-2 bg-white border border-gray-300 rounded text-gray-700 hover:bg-gray-50 font-semibold ${processing ? 'opacity-50 cursor-not-allowed' : ''
                          }`}
                        disabled={processing}
                      >
                        Table {table.tableNumber}
                      </button>
                    ))}
                  {selectedSubTable?.tableNumber !== 'PARCEL' && (
                    <button
                      onClick={() => handleShiftOrder({ _id: null, tableNumber: 'PARCEL' })}
                      className={`px-4 py-2 bg-red-50 border border-red-300 rounded text-red-700 hover:bg-red-100 font-semibold ${processing ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                      disabled={processing}
                    >
                      Parcel
                    </button>
                  )}
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setShowShiftModal(false);
                      setOrdersToShift([]);
                    }}
                    className={`flex-1 px-6 py-3 bg-gray-300 text-gray-800 rounded font-bold hover:bg-gray-400 transition-all ${processing ? 'opacity-50 cursor-not-allowed' : ''
                      }`}
                    disabled={processing}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}