'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'
import { Supplier } from '@/lib/types'
import { Plus, Pencil, Trash2, X } from 'lucide-react'

const empty: Partial<Supplier> = { name: '', contact: '', phone: '', email: '', notes: '' }

export default function SuppliersPage() {
  const qc = useQueryClient()
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState<Partial<Supplier>>(empty)
  const [editing, setEditing] = useState<number | null>(null)

  const { data: suppliers = [], isLoading } = useQuery<Supplier[]>({
    queryKey: ['suppliers'],
    queryFn: () => api.get('/suppliers').then(r => r.data),
  })

  const save = useMutation({
    mutationFn: () => editing ? api.put(`/suppliers/${editing}`, form) : api.post('/suppliers', form),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['suppliers'] }); closeModal() },
  })

  const remove = useMutation({
    mutationFn: (id: number) => api.delete(`/suppliers/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['suppliers'] }),
  })

  function openCreate() { setForm(empty); setEditing(null); setModal(true) }
  function openEdit(s: Supplier) { setForm(s); setEditing(s.id); setModal(true) }
  function closeModal() { setModal(false); setForm(empty); setEditing(null) }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Proveedores</h1>
        <button onClick={openCreate} className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
          <Plus size={16} /> Nuevo proveedor
        </button>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
        {isLoading ? <p className="p-6 text-zinc-400">Cargando...</p> : (
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 border-b border-zinc-200">
              <tr className="text-left text-zinc-500 text-xs uppercase tracking-wide">
                <th className="px-4 py-3">Nombre</th>
                <th className="px-4 py-3">Contacto</th>
                <th className="px-4 py-3">Teléfono</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {suppliers.map(s => (
                <tr key={s.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3 font-medium">{s.name}</td>
                  <td className="px-4 py-3 text-zinc-500">{s.contact ?? '—'}</td>
                  <td className="px-4 py-3 text-zinc-500">{s.phone ?? '—'}</td>
                  <td className="px-4 py-3 text-zinc-500">{s.email ?? '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 justify-end">
                      <button onClick={() => openEdit(s)} className="text-zinc-400 hover:text-zinc-700"><Pencil size={15} /></button>
                      <button onClick={() => remove.mutate(s.id)} className="text-zinc-400 hover:text-red-500"><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-lg">{editing ? 'Editar proveedor' : 'Nuevo proveedor'}</h2>
              <button onClick={closeModal}><X size={18} /></button>
            </div>
            <div className="space-y-3">
              {([['name','Nombre *'],['contact','Contacto'],['phone','Teléfono'],['email','Email']] as [keyof Supplier, string][]).map(([key, label]) => (
                <div key={key}>
                  <label className="text-xs text-zinc-500">{label}</label>
                  <input className="input" value={(form[key] as string) ?? ''} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} />
                </div>
              ))}
              <div>
                <label className="text-xs text-zinc-500">Notas</label>
                <textarea className="input" rows={2} value={form.notes ?? ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={closeModal} className="px-4 py-2 text-sm text-zinc-600 hover:text-zinc-900">Cancelar</button>
              <button onClick={() => save.mutate()} disabled={save.isPending || !form.name} className="px-4 py-2 text-sm bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium disabled:opacity-50">
                {save.isPending ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
