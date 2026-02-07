
import { NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import Ingredient from '@/models/Ingredient'
import { requireAuth, handleAuthError } from '@/lib/auth'

export async function GET(request) {
    try {
        await requireAuth(request)
        await connectDB()

        // Get distinct supplier names
        const distinctSuppliers = await Ingredient.distinct('supplier.name')

        // Format for frontend (needs _id and name)
        const suppliers = distinctSuppliers
            .filter(name => name) // Filter out null/empty
            .map((name, index) => ({
                _id: `supp_${index}`,
                name: name
            }))

        return NextResponse.json(
            {
                success: true,
                data: {
                    suppliers
                }
            },
            { status: 200 }
        )

    } catch (error) {
        if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
            return handleAuthError(error)
        }

        console.error('Get suppliers error:', error)
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        )
    }
}
