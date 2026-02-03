import { NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import User from '@/models/User'
import { requireAuth, handleAuthError } from '@/lib/auth'

// GET all users
export async function GET(request) {
  try {
    // const user = await requireAuth(request)
    await connectDB()

    const { searchParams } = new URL(request.url)

    // Build query
    const query = {}

    // Filter by role
    const role = searchParams.get('role')
    if (role) {
      query.role = role
    }

    // Filter by active status
    const isActive = searchParams.get('isActive')
    if (isActive !== null) {
      query.isActive = isActive === 'true'
    }

    // Search by name or email
    const search = searchParams.get('search')
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ]
    }

    // Pagination
    const page = parseInt(searchParams.get('page')) || 1
    const limit = parseInt(searchParams.get('limit')) || 10
    const skip = (page - 1) * limit

    // Sort
    const sortBy = searchParams.get('sortBy') || 'createdAt'
    const sortOrder = searchParams.get('sortOrder') === 'asc' ? 1 : -1
    const sort = { [sortBy]: sortOrder }

    // Execute query - exclude password field
    const users = await User.find(query)
      .select('-password')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean()

    // Get total count for pagination
    const total = await User.countDocuments(query)

    return NextResponse.json(
      {
        success: true,
        data: {
          users,
          pagination: {
            total,
            page,
            limit,
            pages: Math.ceil(total / limit)
          }
        }
      },
      { status: 200 }
    )
  } catch (error) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
      return handleAuthError(error)
    }

    console.error('Get users error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST - Create new user
export async function POST(request) {
  try {
    const user = await requireAuth(request)
    await connectDB()

    const data = await request.json()

    // Validate required fields
    if (!data.name || !data.email || !data.password) {
      return NextResponse.json(
        { success: false, error: 'Name, email, and password are required' },
        { status: 400 }
      )
    }

    // Check if email already exists
    const existingUser = await User.findOne({ email: data.email })
    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'Email already exists' },
        { status: 409 }
      )
    }

    // Create user
    const newUser = await User.create({
      name: data.name,
      email: data.email,
      password: data.password,
      role: data.role || 'waiter',
      phone: data.phone || '',
      specialization: data.specialization || 'All',
      permissions: data.permissions || {}
    })

    // Return user without password
    const userResponse = await User.findById(newUser._id).select('-password').lean()

    return NextResponse.json(
      {
        success: true,
        message: 'User created successfully',
        data: { user: userResponse }
      },
      { status: 201 }
    )
  } catch (error) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
      return handleAuthError(error)
    }

    console.error('Create user error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
