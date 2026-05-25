'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import api from '@/lib/api'
import { PurchaseOrder } from '@/lib/types'
import { ArrowLeft, CheckCircle, XCircle, Send } from 'lucide-react'

const statusLabel: Record<string, string> = {
  draft: 'Borrador', sent: 'Enviada', received: 'Recibida', cancelled: 'Cancelada',
}
const statusStyle: Record<string, string> = {
  draft: 'bg-zinc-100 text-zinc-600',
  sent: 'bg-blue-100 text-blue-700',
  received: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-500',
}

export default function OrderDetailPage() {
  const { id } = useParams()
  const router = useRouter()
  const qc = useQueryClient()

  const { data: order, isLoading } = useQuery<PurchaseOrder>({
    queryKey: ['order', id],
    queryFn: () => api.get(`/orders/${id}`).then(r => r.data),
  })

  const changeStatus = useMutation({
    mutationFn: (status: string) => api.patch(`/orders/${id}/status`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['order', id] })
      qc.invalidateQueries({ queryKey: ['orders'] })
      qc.invalidateQueries({ queryKey: ['products'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })

  if (isLoading) return <p className="text-zinc-400">Cargando...</p>
  if (!order) return <p className="text-zinc-400">Orden no encontrada.</p>

  const total = order.items?.reduce((acc, i) => acc + (i.quantity * (i.unit_price ?? 0)), 0) ?? 0

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <Link href="/orders" className="text-zinc-400 hover:text-zinc-700"><ArrowLeft size={18} /></Link>
        <h1 className="text-2xl font-bold">OC-{String(order.id).padStart(4, '0')}</h1>
        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusStyle[order.status]}`}>
          {statusLabel[order.status]}
        </span>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 p-5 space-y-3">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div><span className="text-zinc-400">Proveedor:</span> <span className="font-medium ml-1">{order.supplier_name ?? '—'}</span></div>
          <div><span className="text-zinc-400">Creado por:</span> <span className="font-medium ml-1">{order.created_by}</span></div>
          <div><span className="text-zinc-400">Fecha:</span> <span className="ml-1">{new Date(order.created_at).toLocaleString('es-MX')}</span></div>
          {order.notes && <div className="col-span-2"><span className="text-zinc-400">Notas:</span> <span className="ml-1">{order.notes}</span></div>}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 border-b border-zinc-200">
            <tr className="text-left text-zinc-500 text-xs uppercase tracking-wide">
              <th className="px-4 py-3">Producto</th>
              <th className="px-4 py-3 text-right">Cantidad</th>
              <th className="px-4 py-3 text-right">Precio unitario</th>
              <th className="px-4 py-3 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {order.items?.map(item => (
              <tr key={item.id}>
                <td className="px-4 py-3 font-medium">{item.product_name}</td>
                <td className="px-4 py-3 text-right">{item.quantity}</td>
                <td className="px-4 py-3 text-right text-zinc-500">{item.unit_price != null ? `$${item.unit_price}` : '—'}</td>
                <td className="px-4 py-3 text-right font-semibold">
                  {item.unit_price != null ? `$${(item.quantity * item.unit_price).toFixed(2)}` : '—'}
                </td>
              </tr>
            ))}
          </tbody>
          {total > 0 && (
            <tfoot className="border-t border-zinc-200 bg-zinc-50">
              <tr>
                <td colSpan={3} className="px-4 py-3 text-right text-sm font-semibold text-zinc-600">Total</td>
                <td className="px-4 py-3 text-right font-bold text-orange-600">${total.toFixed(2)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {order.status !== 'received' && order.status !== 'cancelled' && (
        <div className="flex gap-3">
          {order.status === 'draft' && (
            <button
              onClick={() => changeStatus.mutate('sent')}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium"
            >
              <Send size={15} /> Marcar como enviada
            </button>
          )}
          <button
            onClick={() => changeStatus.mutate('received')}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-medium"
          >
            <CheckCircle size={15} /> Marcar como recibida
          </button>
          <button
            onClick={() => changeStatus.mutate('cancelled')}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium"
          >
            <XCircle size={15} /> Cancelar
          </button>
        </div>
      )}
    </div>
  )
}
