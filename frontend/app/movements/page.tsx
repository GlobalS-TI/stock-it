'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'
import { Movement, Product } from '@/lib/types'
import { Plus, X, ArrowUpCircle, ArrowDownCircle, Settings } from 'lucide-react'

const typeLabel: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  entry:      { label: 'Entrada',    icon: ArrowUpCircle,   color: 'text-emerald-600' },
  exit:       { label: 'Salida',     icon: ArrowDownCircle, color: 'text-red-500' },
  adjustment: { label: 'Ajuste',     icon: Settings,        color: 'text-blue-500' },
}

const emptyForm = { product_id: 0, type: 'entry' as const, quantity: 1, notes: '', reference: '', created_by: '' }

export default function MovementsPage() {
  const qc = useQueryClient()
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const { data: movements = [], isLoading } = useQuery<Movement[]>({
    queryKey: ['movements'],
    queryFn: () => api.get('/movements').then(r => r.data),
  })

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ['products'],
    queryFn: () => api.get('/products').then(r => r.data),
  })

  const create = useMutation({
    mutationFn: () => api.post('/movements', form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['movements'] })
      qc.invalidateQueries({ queryKey: ['products'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      setModal(false)
      setForm(emptyForm)
    },
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Movimientos</h1>
        <button
          onClick={() => setModal(true)}
          className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <Plus size={16} /> Registrar movimiento
        </button>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
        {isLoading ? (
          <p className="p-6 text-zinc-400">Cargando...</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 border-b border-zinc-200">
              <tr className="text-left text-zinc-500 text-xs uppercase tracking-wide">
                <th className="px-4 py-3">Tipo</th>
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3 text-right">Cantidad</th>
                <th className="px-4 py-3">Referencia</th>
                <th className="px-4 py-3">Notas</th>
                <th className="px-4 py-3">Registrado por</th>
                <th className="px-4 py-3">Fecha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {movements.map(m => {
                const t = typeLabel[m.type]
                const Icon = t.icon
                return (
                  <tr key={m.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3">
                      <div className={`flex items-center gap-1.5 font-medium ${t.color}`}>
                        <Icon size={15} />
                        {t.label}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium">{m.product_name}</td>
                    <td className="px-4 py-3 text-right font-semibold">{m.quantity}</td>
                    <td className="px-4 py-3 text-zinc-400 font-mono text-xs">{m.reference ?? '—'}</td>
                    <td className="px-4 py-3 text-zinc-500 max-w-xs truncate">{m.notes ?? '—'}</td>
                    <td className="px-4 py-3 text-zinc-400">{m.created_by}</td>
                    <td className="px-4 py-3 text-zinc-400 text-xs">
                      {new Date(m.created_at).toLocaleString('es-MX')}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {modal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-lg">Registrar movimiento</h2>
              <button onClick={() => setModal(false)}><X size={18} /></button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-zinc-500">Producto</label>
                <select className="input" value={form.product_id} onChange={e => setForm(f => ({ ...f, product_id: Number(e.target.value) }))}>
                  <option value={0}>Selecciona un producto</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name} (stock: {p.current_stock})</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-zinc-500">Tipo</label>
                <select className="input" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as typeof form.type }))}>
                  <option value="entry">Entrada</option>
                  <option value="exit">Salida</option>
                  <option value="adjustment">Ajuste</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-zinc-500">Cantidad</label>
                <input type="number" min={1} className="input" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: Number(e.target.value) }))} />
              </div>
              <div>
                <label className="text-xs text-zinc-500">Referencia (opcional)</label>
                <input className="input" placeholder="ej. OC-001, Venta-234..." value={form.reference} onChange={e => setForm(f => ({ ...f, reference: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-zinc-500">Notas (opcional)</label>
                <textarea className="input" rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-zinc-500">Registrado por</label>
                <input className="input" placeholder="Tu nombre" value={form.created_by} onChange={e => setForm(f => ({ ...f, created_by: e.target.value }))} />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setModal(false)} className="px-4 py-2 text-sm text-zinc-600 hover:text-zinc-900">Cancelar</button>
              <button
                onClick={() => create.mutate()}
                disabled={create.isPending || !form.product_id}
                className="px-4 py-2 text-sm bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium disabled:opacity-50"
              >
                {create.isPending ? 'Guardando...' : 'Registrar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
