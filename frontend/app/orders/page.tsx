'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import api from '@/lib/api'
import { PurchaseOrder, Supplier, Product } from '@/lib/types'
import { Plus, X, Eye } from 'lucide-react'

const statusStyle: Record<string, string> = {
  draft:     'bg-zinc-100 text-zinc-600',
  sent:      'bg-blue-100 text-blue-700',
  received:  'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-500',
}
const statusLabel: Record<string, string> = {
  draft: 'Borrador', sent: 'Enviada', received: 'Recibida', cancelled: 'Cancelada',
}

export default function OrdersPage() {
  const qc = useQueryClient()
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ supplier_id: '', notes: '', created_by: '' })
  const [items, setItems] = useState([{ product_id: 0, quantity: 1, unit_price: '' }])

  const { data: orders = [], isLoading } = useQuery<PurchaseOrder[]>({
    queryKey: ['orders'],
    queryFn: () => api.get('/orders').then(r => r.data),
  })

  const { data: suppliers = [] } = useQuery<Supplier[]>({
    queryKey: ['suppliers'],
    queryFn: () => api.get('/suppliers').then(r => r.data),
  })

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ['products'],
    queryFn: () => api.get('/products').then(r => r.data),
  })

  const create = useMutation({
    mutationFn: () => api.post('/orders', {
      supplier_id: form.supplier_id ? Number(form.supplier_id) : undefined,
      notes: form.notes || undefined,
      created_by: form.created_by || 'sistema',
      items: items.filter(i => i.product_id).map(i => ({
        product_id: i.product_id,
        quantity: i.quantity,
        unit_price: i.unit_price ? Number(i.unit_price) : undefined,
      })),
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] })
      setModal(false)
      setForm({ supplier_id: '', notes: '', created_by: '' })
      setItems([{ product_id: 0, quantity: 1, unit_price: '' }])
    },
  })

  function addItem() { setItems(i => [...i, { product_id: 0, quantity: 1, unit_price: '' }]) }
  function removeItem(idx: number) { setItems(i => i.filter((_, n) => n !== idx)) }
  function updateItem(idx: number, key: string, val: string | number) {
    setItems(i => i.map((item, n) => n === idx ? { ...item, [key]: val } : item))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Órdenes de compra</h1>
        <button
          onClick={() => setModal(true)}
          className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <Plus size={16} /> Nueva orden
        </button>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
        {isLoading ? (
          <p className="p-6 text-zinc-400">Cargando...</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 border-b border-zinc-200">
              <tr className="text-left text-zinc-500 text-xs uppercase tracking-wide">
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Proveedor</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Creado por</th>
                <th className="px-4 py-3">Fecha</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {orders.map(o => (
                <tr key={o.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3 font-mono text-zinc-500">OC-{String(o.id).padStart(4, '0')}</td>
                  <td className="px-4 py-3 font-medium">{o.supplier_name ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusStyle[o.status]}`}>
                      {statusLabel[o.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-zinc-400">{o.created_by}</td>
                  <td className="px-4 py-3 text-zinc-400 text-xs">{new Date(o.created_at).toLocaleDateString('es-MX')}</td>
                  <td className="px-4 py-3">
                    <Link href={`/orders/${o.id}`} className="text-zinc-400 hover:text-orange-500 flex justify-end">
                      <Eye size={15} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-lg">Nueva orden de compra</h2>
              <button onClick={() => setModal(false)}><X size={18} /></button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-xs text-zinc-500">Proveedor</label>
                <select className="input" value={form.supplier_id} onChange={e => setForm(f => ({ ...f, supplier_id: e.target.value }))}>
                  <option value="">Sin proveedor</option>
                  {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-zinc-500">Creado por</label>
                <input className="input" placeholder="Tu nombre" value={form.created_by} onChange={e => setForm(f => ({ ...f, created_by: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-zinc-500">Notas</label>
                <input className="input" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-zinc-600 uppercase tracking-wide">Artículos</label>
                <button onClick={addItem} className="text-xs text-orange-500 hover:text-orange-700 font-medium">+ Agregar</button>
              </div>
              <div className="space-y-2">
                {items.map((item, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <select className="input flex-1" value={item.product_id} onChange={e => updateItem(idx, 'product_id', Number(e.target.value))}>
                      <option value={0}>Producto</option>
                      {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                    <input type="number" min={1} className="input w-20" placeholder="Qty" value={item.quantity} onChange={e => updateItem(idx, 'quantity', Number(e.target.value))} />
                    <input type="number" step="0.01" className="input w-28" placeholder="Precio unit." value={item.unit_price} onChange={e => updateItem(idx, 'unit_price', e.target.value)} />
                    <button onClick={() => removeItem(idx)} className="text-zinc-300 hover:text-red-500"><X size={16} /></button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setModal(false)} className="px-4 py-2 text-sm text-zinc-600 hover:text-zinc-900">Cancelar</button>
              <button
                onClick={() => create.mutate()}
                disabled={create.isPending}
                className="px-4 py-2 text-sm bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium disabled:opacity-50"
              >
                {create.isPending ? 'Guardando...' : 'Crear orden'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
