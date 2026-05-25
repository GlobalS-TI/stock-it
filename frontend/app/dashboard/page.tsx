'use client'

import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api'
import { DashboardData, StockAlert } from '@/lib/types'
import { Package, TrendingDown, Boxes, DollarSign, AlertTriangle } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'

function StatCard({
  label, value, icon: Icon, color,
}: { label: string; value: string | number; icon: React.ElementType; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-zinc-200 p-5 flex items-center gap-4">
      <div className={`p-3 rounded-lg ${color}`}>
        <Icon size={20} className="text-white" />
      </div>
      <div>
        <p className="text-xs text-zinc-500 font-medium uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold text-zinc-900">{value}</p>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ['dashboard'],
    queryFn: () => api.get('/reports/dashboard').then(r => r.data),
  })

  const { data: alerts } = useQuery<StockAlert[]>({
    queryKey: ['low-stock'],
    queryFn: () => api.get('/products/alerts/low-stock').then(r => r.data),
  })

  if (isLoading) return <p className="text-zinc-400">Cargando...</p>

  const s = data?.summary

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-zinc-900">Dashboard</h1>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Productos activos" value={s?.total_products ?? 0} icon={Package} color="bg-blue-500" />
        <StatCard label="Unidades totales" value={s?.total_units ?? 0} icon={Boxes} color="bg-orange-500" />
        <StatCard label="Stock bajo" value={s?.low_stock_count ?? 0} icon={TrendingDown} color="bg-red-500" />
        <StatCard
          label="Valor inventario"
          value={`$${(s?.stock_value ?? 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })}`}
          icon={DollarSign}
          color="bg-emerald-500"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-zinc-200 p-5">
          <h2 className="text-sm font-semibold text-zinc-700 mb-4">Movimientos últimos 30 días</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={data?.movements_30_days ?? []}>
              <XAxis dataKey="period" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="entries" name="Entradas" fill="#f97316" radius={[4, 4, 0, 0]} />
              <Bar dataKey="exits" name="Salidas" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl border border-zinc-200 p-5">
          <h2 className="text-sm font-semibold text-zinc-700 mb-4">Stock por categoría</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={data?.by_category ?? []}>
              <XAxis dataKey="category" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="units" name="Unidades" fill="#f97316" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {alerts && alerts.length > 0 && (
        <div className="bg-white rounded-xl border border-red-200 p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={18} className="text-red-500" />
            <h2 className="text-sm font-semibold text-zinc-700">Productos con stock bajo</h2>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-zinc-400 border-b border-zinc-100">
                <th className="pb-2">SKU</th>
                <th className="pb-2">Producto</th>
                <th className="pb-2 text-right">Stock actual</th>
                <th className="pb-2 text-right">Stock mínimo</th>
              </tr>
            </thead>
            <tbody>
              {alerts.map(a => (
                <tr key={a.product_id} className="border-b border-zinc-50">
                  <td className="py-2 font-mono text-xs text-zinc-500">{a.sku}</td>
                  <td className="py-2 font-medium">{a.name}</td>
                  <td className="py-2 text-right text-red-600 font-semibold">{a.current_stock}</td>
                  <td className="py-2 text-right text-zinc-500">{a.min_stock}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
