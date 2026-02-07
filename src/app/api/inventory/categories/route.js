
import { NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import { requireAuth, handleAuthError } from '@/lib/auth'

export async function GET(request) {
    try {
        await requireAuth(request)
        await connectDB()

        const categories = [
            { id: 'Vegetables', name: 'Vegetables', icon: '🥦' },
            { id: 'Fruits', name: 'Fruits', icon: '🍎' },
            { id: 'Grains', name: 'Grains', icon: '🌾' },
            { id: 'Dairy', name: 'Dairy', icon: '🥛' },
            { id: 'Meat', name: 'Meat', icon: '🥩' },
            { id: 'Seafood', name: 'Seafood', icon: '🐟' },
            { id: 'Spices', name: 'Spices', icon: '🌶️' },
            { id: 'Oils', name: 'Oils', icon: '🛢️' },
            { id: 'Beverages', name: 'Beverages', icon: '🥤' },
            { id: 'Other', name: 'Other', icon: '📦' }
        ]

        return NextResponse.json(
            {
                success: true,
                data: {
                    categories
                }
            },
            { status: 200 }
        )

    } catch (error) {
        if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
            return handleAuthError(error)
        }

        console.error('Get categories error:', error)
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}
