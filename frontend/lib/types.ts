export interface Category {
  id: number
  name: string
  created_at: string
}

export interface Supplier {
  id: number
  name: string
  contact?: string
  phone?: string
  email?: string
  notes?: string
}

export interface Product {
  id: number
  sku: string
  name: string
  category_id?: number
  category_name?: string
  unit: string
  min_stock: number
  current_stock: number
  cost_price?: number
  sale_price?: number
  active: boolean
}

export interface Movement {
  id: number
  product_id: number
  product_name?: string
  type: 'entry' | 'exit' | 'adjustment'
  quantity: number
  notes?: string
  reference?: string
  created_by: string
  created_at: string
}

export interface PurchaseOrderItem {
  id?: number
  order_id?: number
  product_id: number
  product_name?: string
  quantity: number
  unit_price?: number
}

export interface PurchaseOrder {
  id: number
  supplier_id?: number
  supplier_name?: string
  status: 'draft' | 'sent' | 'received' | 'cancelled'
  notes?: string
  created_by: string
  created_at: string
  updated_at: string
  items?: PurchaseOrderItem[]
}

export interface DashboardData {
  summary: {
    total_products: number
    total_units: number
    low_stock_count: number
    stock_value: number
  }
  by_category: { category: string; products: number; units: number }[]
  movements_30_days: { period: string; entries: number; exits: number }[]
}

export interface StockAlert {
  product_id: number
  sku: string
  name: string
  current_stock: number
  min_stock: number
}
