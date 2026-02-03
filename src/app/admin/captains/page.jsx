'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAdmin } from '@/context/AdminContext'
import AdminNavbar from '@/components/admin/AdminNavbar'
import AdminSidebar from '@/components/admin/AdminSidebar'
import toast from 'react-hot-toast'

export default function StaffManagementPage() {
  const router = useRouter()
  const { isAuthenticated } = useAdmin()
  const [staff, setStaff] = useState([])
  const [loading, setLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [filterRole, setFilterRole] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isEditMode, setIsEditMode] = useState(false)
  const [selectedStaff, setSelectedStaff] = useState(null)
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    pages: 1
  })
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'waiter',
    phone: '',
    specialization: 'All',
  })

  // Fetch staff from API
  const fetchStaff = async (page = 1) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/users?page=${page}`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch staff')
      }

      const data = await response.json()
      
      if (data.success) {
        setStaff(data.data.users || [])
        if (data.data.pagination) {
          setPagination(data.data.pagination)
        }
      } else {
        throw new Error(data.message || 'Failed to fetch staff')
      }
    } catch (error) {
      console.error('Error fetching staff:', error)
      toast.error('Failed to load staff members')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStaff()
  }, [])

  // Calculate role counts
  const roleCounts = {
    all: staff.length,
    admin: staff.filter(s => s.role === 'admin').length,
    manager: staff.filter(s => s.role === 'manager').length,
    captain: staff.filter(s => s.role === 'captain').length,
    waiter: staff.filter(s => s.role === 'waiter').length,
    chef: staff.filter(s => s.role === 'chef').length,
    kitchen_staff: staff.filter(s => s.role === 'kitchen_staff').length,
  }

  // Filter staff
  const filteredStaff = staff.filter(member => {
    const matchesRole = filterRole === 'all' || member.role === filterRole
    const matchesSearch = 
      member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (member.phone && member.phone.includes(searchQuery))
    return matchesRole && matchesSearch
  })

  const openCreateModal = () => {
    setIsEditMode(false)
    setSelectedStaff(null)
    setFormData({
      name: '',
      email: '',
      password: '',
      role: 'waiter',
      phone: '',
      specialization: 'All',
    })
    setIsModalOpen(true)
  }

  const openEditModal = (member) => {
    setIsEditMode(true)
    setSelectedStaff(member)
    setFormData({
      name: member.name,
      email: member.email,
      password: '', // Don't populate password
      role: member.role,
      phone: member.phone || '',
      specialization: member.specialization || 'All',
    })
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setTimeout(() => {
      setIsEditMode(false)
      setSelectedStaff(null)
      setFormData({
        name: '',
        email: '',
        password: '',
        role: 'waiter',
        phone: '',
        specialization: 'All',
      })
    }, 300)
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Validation
    if (!formData.name || !formData.email) {
      toast.error('Please fill all required fields')
      return
    }

    if (!isEditMode && !formData.password) {
      toast.error('Password is required for new staff')
      return
    }

    try {
      const url = isEditMode 
        ? `/api/users/${selectedStaff._id || selectedStaff.id}`
        : '/api/auth/register'
      
      const method = isEditMode ? 'PUT' : 'POST'
      
      const payload = { ...formData }
      // Don't send password if it's empty during edit
      if (isEditMode && !formData.password) {
        delete payload.password
      }

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        toast.success(isEditMode ? 'Staff updated successfully' : 'Staff member added successfully')
        closeModal()
        fetchStaff()
      } else {
        throw new Error(data.error || data.message || 'Failed to save staff')
      }
    } catch (error) {
      console.error('Error saving staff:', error)
      toast.error(error.message || 'Failed to save staff member')
    }
  }

  const handleDelete = async (memberId) => {
    if (!confirm('Are you sure you want to delete this staff member?')) {
      return
    }

    try {
      const response = await fetch(`/api/users/${memberId}`, {
        method: 'DELETE',
      })

      const data = await response.json()

      if (response.ok && data.success) {
        toast.success('Staff member deleted successfully')
        fetchStaff()
      } else {
        throw new Error(data.error || 'Failed to delete staff')
      }
    } catch (error) {
      console.error('Error deleting staff:', error)
      toast.error('Failed to delete staff member')
    }
  }

  const getRoleBadgeColor = (role) => {
    const colors = {
      admin: 'bg-red-100 text-red-700',
      manager: 'bg-purple-100 text-purple-700',
      captain: 'bg-blue-100 text-blue-700',
      waiter: 'bg-green-100 text-green-700',
      chef: 'bg-orange-100 text-orange-700',
      kitchen_staff: 'bg-yellow-100 text-yellow-700',
    }
    return colors[role] || 'bg-gray-100 text-gray-700'
  }

  const getRoleIcon = (role) => {
    const icons = {
      admin: '👑',
      manager: '📋',
      captain: '🎖️',
      waiter: '🍽️',
      chef: '👨‍🍳',
      kitchen_staff: '🔪',
    }
    return icons[role] || '👤'
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading staff...</p>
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
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => router.back()}
                    className="w-10 h-10 rounded-lg bg-white border-2 border-gray-200 flex items-center justify-center hover:border-primary-300 transition-all"
                  >
                    <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <div>
                    <h1 className="text-3xl font-bold text-gray-900">Staff Management</h1>
                    <p className="text-gray-600 mt-1">{pagination.total} total staff members</p>
                  </div>
                </div>
                <button
                  onClick={openCreateModal}
                  className="px-6 py-3 bg-orange-500 text-white rounded-xl font-semibold hover:bg-primary-600 transition-all flex items-center space-x-2 shadow-lg"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  <span>Add Staff Member</span>
                </button>
              </div>

              {/* Search Bar */}
              <div className="mb-6">
                <div className="relative">
                  <svg className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 transform -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <input
                    type="text"
                    placeholder="Search by name, email, or phone..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full px-4 py-3 pl-12 bg-white border-2 border-gray-200 rounded-xl focus:border-primary-300 focus:outline-none transition-all"
                  />
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="flex overflow-x-auto space-x-2 pb-2 scrollbar-hide">
                <button
                  onClick={() => setFilterRole('all')}
                  className={`flex-shrink-0 px-4 py-2.5 rounded-lg font-medium transition-all text-sm ${
                    filterRole === 'all'
                      ? 'bg-orange-500 text-white shadow-md'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                  }`}
                >
                  All ({roleCounts.all})
                </button>
                <button
                  onClick={() => setFilterRole('admin')}
                  className={`flex-shrink-0 px-4 py-2.5 rounded-lg font-medium transition-all text-sm ${
                    filterRole === 'admin'
                      ? 'bg-red-500 text-white shadow-md'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                  }`}
                >
                  👑 Admin ({roleCounts.admin})
                </button>
                <button
                  onClick={() => setFilterRole('manager')}
                  className={`flex-shrink-0 px-4 py-2.5 rounded-lg font-medium transition-all text-sm ${
                    filterRole === 'manager'
                      ? 'bg-purple-500 text-white shadow-md'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                  }`}
                >
                  📋 Manager ({roleCounts.manager})
                </button>
                <button
                  onClick={() => setFilterRole('captain')}
                  className={`flex-shrink-0 px-4 py-2.5 rounded-lg font-medium transition-all text-sm ${
                    filterRole === 'captain'
                      ? 'bg-blue-500 text-white shadow-md'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                  }`}
                >
                  🎖️ Captain ({roleCounts.captain})
                </button>
                <button
                  onClick={() => setFilterRole('waiter')}
                  className={`flex-shrink-0 px-4 py-2.5 rounded-lg font-medium transition-all text-sm ${
                    filterRole === 'waiter'
                      ? 'bg-green-500 text-white shadow-md'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                  }`}
                >
                  🍽️ Waiter ({roleCounts.waiter})
                </button>
                <button
                  onClick={() => setFilterRole('chef')}
                  className={`flex-shrink-0 px-4 py-2.5 rounded-lg font-medium transition-all text-sm ${
                    filterRole === 'chef'
                      ? 'bg-orange-500 text-white shadow-md'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                  }`}
                >
                  👨‍🍳 Chef ({roleCounts.chef})
                </button>
                <button
                  onClick={() => setFilterRole('kitchen_staff')}
                  className={`flex-shrink-0 px-4 py-2.5 rounded-lg font-medium transition-all text-sm ${
                    filterRole === 'kitchen_staff'
                      ? 'bg-yellow-500 text-white shadow-md'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                  }`}
                >
                  🔪 Kitchen Staff ({roleCounts.kitchen_staff})
                </button>
              </div>
            </div>

            {/* Staff Table */}
            {filteredStaff.length > 0 ? (
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden border-2 border-gray-200">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b-2 border-gray-200">
                      <tr>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Staff Member
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Email
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Phone
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Role
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Specialization
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Last Login
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {filteredStaff.map((member) => (
                        <tr key={member._id || member.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center text-xl">
                                {member.avatar || getRoleIcon(member.role)}
                              </div>
                              <div>
                                <p className="font-semibold text-gray-900">{member.name}</p>
                                <p className="text-xs text-gray-500">
                                  Joined {formatDate(member.createdAt)}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-sm text-gray-900">{member.email}</p>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-sm text-gray-900">{member.phone || 'N/A'}</p>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center space-x-1 px-3 py-1 rounded-lg text-xs font-semibold ${getRoleBadgeColor(member.role)}`}>
                              <span>{getRoleIcon(member.role)}</span>
                              <span className="capitalize">{member.role.replace('_', ' ')}</span>
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-sm text-gray-900">{member.specialization || 'N/A'}</p>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-sm text-gray-900">
                              {member.lastLogin ? formatDate(member.lastLogin) : 'Never'}
                            </p>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              member.isActive 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {member.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end space-x-2">
                              <button
                                onClick={() => openEditModal(member)}
                                className="px-3 py-1.5 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 transition-all"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDelete(member._id || member.id)}
                                className="px-3 py-1.5 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600 transition-all"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {pagination.pages > 1 && (
                  <div className="px-6 py-4 border-t-2 border-gray-200 flex items-center justify-between">
                    <p className="text-sm text-gray-600">
                      Showing page {pagination.page} of {pagination.pages} ({pagination.total} total staff)
                    </p>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => fetchStaff(pagination.page - 1)}
                        disabled={pagination.page === 1}
                        className="px-4 py-2 bg-white border-2 border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => fetchStaff(pagination.page + 1)}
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
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">
                  No Staff Members Found
                </h3>
                <p className="text-gray-600 mb-6">
                  {searchQuery ? 'No staff match your search criteria' : 'Get started by adding your first staff member'}
                </p>
                <button
                  onClick={openCreateModal}
                  className="px-6 py-3 bg-orange-500 text-white rounded-lg font-semibold hover:bg-primary-600 transition-all"
                >
                  Add Staff Member
                </button>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Add/Edit Staff Modal */}
      {isModalOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
          onClick={closeModal}
        >
          <div 
            className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-primary-500 to-primary-600 px-6 py-5 flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">
                    {isEditMode ? 'Edit Staff Member' : 'Add New Staff Member'}
                  </h2>
                  <p className="text-primary-100 text-sm">
                    {isEditMode ? 'Update staff information' : 'Fill in the details below'}
                  </p>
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
            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
              <div className="space-y-5">
                {/* Name */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl focus:border-primary-300 focus:outline-none transition-all"
                    placeholder="Enter full name"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    required
                    disabled={isEditMode}
                    className={`w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl focus:border-primary-300 focus:outline-none transition-all ${
                      isEditMode ? 'opacity-60 cursor-not-allowed' : ''
                    }`}
                    placeholder="email@example.com"
                  />
                  {isEditMode && (
                    <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Password {!isEditMode && <span className="text-red-500">*</span>}
                  </label>
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    required={!isEditMode}
                    className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl focus:border-primary-300 focus:outline-none transition-all"
                    placeholder={isEditMode ? 'Leave blank to keep current password' : 'Enter password (min 6 characters)'}
                    minLength={!isEditMode ? 6 : undefined}
                  />
                  {isEditMode && (
                    <p className="text-xs text-gray-500 mt-1">Leave blank to keep current password</p>
                  )}
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl focus:border-primary-300 focus:outline-none transition-all"
                    placeholder="+91 98765 43210"
                  />
                </div>

                {/* Role */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Role <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="role"
                    value={formData.role}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl focus:border-primary-300 focus:outline-none transition-all"
                  >
                    <option value="waiter">🍽️ Waiter</option>
                    <option value="captain">🎖️ Captain</option>
                    <option value="chef">👨‍🍳 Chef</option>
                    <option value="kitchen_staff">🔪 Kitchen Staff</option>
                    <option value="manager">📋 Manager</option>
                    <option value="admin">👑 Admin</option>
                  </select>
                </div>

                {/* Specialization (only for chef and kitchen_staff) */}
                {(formData.role === 'chef' || formData.role === 'kitchen_staff') && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Specialization
                    </label>
                    <select
                      name="specialization"
                      value={formData.specialization}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl focus:border-primary-300 focus:outline-none transition-all"
                    >
                      <option value="All">All</option>
                      <option value="Main Course">Main Course</option>
                      <option value="Starters">Starters</option>
                      <option value="Desserts">Desserts</option>
                      <option value="Breads & Tandoor">Breads & Tandoor</option>
                    </select>
                  </div>
                )}
              </div>
            </form>

            {/* Modal Footer */}
            <div className="bg-gray-50 px-6 py-4 border-t-2 border-gray-200 flex justify-end space-x-3">
              <button
                type="button"
                onClick={closeModal}
                className="px-6 py-2.5 bg-white border-2 border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                className="px-6 py-2.5 bg-orange-500 text-white rounded-lg font-semibold hover:bg-primary-600 transition-all"
              >
                {isEditMode ? 'Update Staff' : 'Add Staff'}
              </button>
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