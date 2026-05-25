'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api'
import { ArrowUpCircle, ArrowDownCircle, Settings } from 'lucide-react'

const typeLabel: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  entry:      { label: 'Entrada',  icon: ArrowUpCircle,   color: 'text-emerald-600' },
  exit:       { label: 'Salida',   icon: ArrowDownCircle, color: 'text-red-500' },
  adjustment: { label: 'Ajuste',   icon: Settings,        color: 'text-blue-500' },
}

export default function ReportsPage() {
  const today = new Date().toISOString().slice(0, 10)
  const firstDay = today.slice(0, 8) + '01'

  const [from, setFrom] = useState(firstDay)
  const [to, setTo]     = useState(today)
  const [type, setType] = useState('')

  const params = new URLSearchParams({ from, to, ...(type ? { type } : {}) })

  const { data = [], isLoading, refetch } = useQuery<Record<string, unknown>[]>({
    queryKey: ['report-movements', from, to, type],
    queryFn: () => api.get(`/reports/movements?${params}`).then(r => r.data),
  })

  const entries = (data as { type?: string; quantity?: number }[]).filter(m => m.type === 'entry').reduce((a, m) => a + (Number(m.quantity) || 0), 0)
  const exits   = (data as { type?: string; quantity?: number }[]).filter(m => m.type === 'exit').reduce((a, m) => a + (Number(m.quantity) || 0), 0)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Reportes</h1>

      <div className="bg-white rounded-xl border border-zinc-200 p-5 flex flex-wrap gap-4 items-end">
        <div>
          <label className="text-xs text-zinc-500 block mb-1">Desde</label>
          <input type="date" className="input" value={from} onChange={e => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="text-xs text-zinc-500 block mb-1">Hasta</label>
          <input type="date" className="input" value={to} onChange={e => setTo(e.target.value)} />
        </div>
        <div>
          <label className="text-xs text-zinc-500 block mb-1">Tipo</label>
          <select className="input" value={type} onChange={e => setType(e.target.value)}>
            <option value="">Todos</option>
            <option value="entry">Entradas</option>
            <option value="exit">Salidas</option>
            <option value="adjustment">Ajustes</option>
          </select>
        </div>
        <button onClick={() => refetch()} className="px-4 py-2 text-sm bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium">
          Filtrar
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-4 text-center">
          <p className="text-xs text-zinc-400 uppercase tracking-wide mb-1">Movimientos</p>
          <p className="text-3xl font-bold text-zinc-900">{data.length}</p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 text-center">
          <p className="text-xs text-zinc-400 uppercase tracking-wide mb-1">Total entradas</p>
          <p className="text-3xl font-bold text-emerald-600">{entries}</p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 text-center">
          <p className="text-xs text-zinc-400 uppercase tracking-wide mb-1">Total salidas</p>
          <p className="text-3xl font-bold text-red-500">{exits}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
        {isLoading ? <p className="p-6 text-zinc-400">Cargando...</p> : (
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 border-b border-zinc-200">
              <tr className="text-left text-zinc-500 text-xs uppercase tracking-wide">
                <th className="px-4 py-3">Tipo</th>
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3 text-right">Cantidad</th>
                <th className="px-4 py-3">Referencia</th>
                <th className="px-4 py-3">Registrado por</th>
                <th className="px-4 py-3">Fecha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {(data as { type: string; product_name: unknown; quantity: unknown; reference: unknown; created_by: unknown; created_at: unknown }[]).map((m, i) => {
                const t = typeLabel[m.type] ?? typeLabel.entry
                const Icon = t.icon
                return (
                  <tr key={i} className="hover:bg-zinc-50">
                    <td className="px-4 py-3">
                      <div className={`flex items-center gap-1.5 font-medium ${t.color}`}>
                        <Icon size={14} />{t.label}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium">{String(m.product_name ?? '—')}</td>
                    <td className="px-4 py-3 text-right font-semibold">{String(m.quantity)}</td>
                    <td className="px-4 py-3 text-zinc-400 font-mono text-xs">{String(m.reference ?? '—')}</td>
                    <td className="px-4 py-3 text-zinc-400">{String(m.created_by)}</td>
                    <td className="px-4 py-3 text-zinc-400 text-xs">{new Date(String(m.created_at)).toLocaleString('es-MX')}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
