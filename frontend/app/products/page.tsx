'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'
import { Product, Category } from '@/lib/types'
import { Plus, Pencil, Trash2, X, Upload, Download, CheckCircle, AlertCircle } from 'lucide-react'

const UNITS = ['pza', 'kg', 'lt', 'caja', 'bolsa', 'rollo', 'par']

const empty: Partial<Product> = {
  sku: '', name: '', unit: 'pza', min_stock: 0, active: true,
}

interface ImportResult {
  imported: number
  skipped: number
  errors: string[]
}

export default function ProductsPage() {
  const qc = useQueryClient()
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState<Partial<Product>>(empty)
  const [editing, setEditing] = useState<number | null>(null)
  const [importModal, setImportModal] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const [importing, setImporting] = useState(false)

  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: ['products'],
    queryFn: () => api.get('/products?all=true').then(r => r.data),
  })

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => api.get('/categories').then(r => r.data),
  })

  const save = useMutation({
    mutationFn: () =>
      editing
        ? api.put(`/products/${editing}`, form)
        : api.post('/products', form),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['products'] }); closeModal() },
  })

  const remove = useMutation({
    mutationFn: (id: number) => api.delete(`/products/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['products'] }),
  })

  function openCreate() { setForm(empty); setEditing(null); setModal(true) }
  function openEdit(p: Product) { setForm(p); setEditing(p.id); setModal(true) }
  function closeModal() { setModal(false); setForm(empty); setEditing(null) }

  function closeImportModal() {
    setImportModal(false)
    setImportFile(null)
    setImportResult(null)
  }

  function downloadTemplate() {
    const content = 'sku,nombre,categoria,unidad,stock_minimo,precio_costo,precio_venta\nFS-001,Sal de ajo ahumado,Sazonadores,kg,5,50.00,80.00\nFS-002,Salsa habanero,Salsas,pza,10,35.00,60.00'
    const blob = new Blob([content], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'plantilla_productos.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleImport() {
    if (!importFile) return
    setImporting(true)
    const formData = new FormData()
    formData.append('file', importFile)
    try {
      const res = await api.post('/products/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setImportResult(res.data)
      qc.invalidateQueries({ queryKey: ['products'] })
      qc.invalidateQueries({ queryKey: ['categories'] })
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Error al importar'
      setImportResult({ imported: 0, skipped: 0, errors: [msg] })
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Productos</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setImportModal(true)}
            className="flex items-center gap-2 border border-zinc-200 hover:bg-zinc-50 text-zinc-700 text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <Upload size={16} /> Importar CSV
          </button>
          <button
            onClick={openCreate}
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <Plus size={16} /> Nuevo producto
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
        {isLoading ? (
          <p className="p-6 text-zinc-400">Cargando...</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 border-b border-zinc-200">
              <tr className="text-left text-zinc-500 text-xs uppercase tracking-wide">
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Nombre</th>
                <th className="px-4 py-3">Categoría</th>
                <th className="px-4 py-3">Unidad</th>
                <th className="px-4 py-3 text-right">Stock actual</th>
                <th className="px-4 py-3 text-right">Mínimo</th>
                <th className="px-4 py-3 text-right">Costo</th>
                <th className="px-4 py-3 text-center">Estado</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {products.map(p => (
                <tr key={p.id} className="hover:bg-zinc-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-zinc-500">{p.sku}</td>
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3 text-zinc-500">{p.category_name ?? '—'}</td>
                  <td className="px-4 py-3 text-zinc-500">{p.unit}</td>
                  <td className={`px-4 py-3 text-right font-semibold ${p.current_stock <= p.min_stock ? 'text-red-600' : 'text-zinc-900'}`}>
                    {p.current_stock}
                  </td>
                  <td className="px-4 py-3 text-right text-zinc-400">{p.min_stock}</td>
                  <td className="px-4 py-3 text-right text-zinc-500">
                    {p.cost_price != null ? `$${p.cost_price}` : '—'}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${p.active ? 'bg-emerald-100 text-emerald-700' : 'bg-zinc-100 text-zinc-500'}`}>
                      {p.active ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 justify-end">
                      <button onClick={() => openEdit(p)} className="text-zinc-400 hover:text-zinc-700">
                        <Pencil size={15} />
                      </button>
                      <button onClick={() => remove.mutate(p.id)} className="text-zinc-400 hover:text-red-500">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {importModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-lg">Importar productos desde CSV</h2>
              <button onClick={closeImportModal}><X size={18} /></button>
            </div>

            {!importResult ? (
              <>
                <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-4 text-xs text-zinc-600 space-y-1">
                  <p className="font-semibold text-zinc-700 mb-2">Columnas del CSV:</p>
                  <p><span className="font-mono bg-zinc-200 px-1 rounded">sku</span>, <span className="font-mono bg-zinc-200 px-1 rounded">nombre</span> — requeridos</p>
                  <p><span className="font-mono bg-zinc-200 px-1 rounded">categoria</span>, <span className="font-mono bg-zinc-200 px-1 rounded">unidad</span>, <span className="font-mono bg-zinc-200 px-1 rounded">stock_minimo</span>, <span className="font-mono bg-zinc-200 px-1 rounded">precio_costo</span>, <span className="font-mono bg-zinc-200 px-1 rounded">precio_venta</span> — opcionales</p>
                  <p className="text-zinc-400 mt-2">Si el SKU ya existe, se actualizará el producto. Las categorías nuevas se crean automáticamente.</p>
                </div>

                <button
                  onClick={downloadTemplate}
                  className="flex items-center gap-2 text-xs text-orange-600 hover:text-orange-800 font-medium"
                >
                  <Download size={13} /> Descargar plantilla de ejemplo
                </button>

                <div
                  className="border-2 border-dashed border-zinc-200 rounded-lg p-6 text-center cursor-pointer hover:border-orange-400 transition-colors"
                  onClick={() => document.getElementById('csv-input')?.click()}
                >
                  <Upload size={24} className="mx-auto text-zinc-300 mb-2" />
                  {importFile ? (
                    <p className="text-sm font-medium text-zinc-700">{importFile.name}</p>
                  ) : (
                    <p className="text-sm text-zinc-400">Haz clic para seleccionar un archivo .csv</p>
                  )}
                  <input
                    id="csv-input"
                    type="file"
                    accept=".csv"
                    className="hidden"
                    onChange={e => setImportFile(e.target.files?.[0] ?? null)}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button onClick={closeImportModal} className="px-4 py-2 text-sm text-zinc-600 hover:text-zinc-900">Cancelar</button>
                  <button
                    onClick={handleImport}
                    disabled={!importFile || importing}
                    className="px-4 py-2 text-sm bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium disabled:opacity-50"
                  >
                    {importing ? 'Importando...' : 'Importar'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className={`rounded-lg p-4 ${importResult.imported > 0 ? 'bg-emerald-50 border border-emerald-200' : 'bg-red-50 border border-red-200'}`}>
                  <div className="flex items-center gap-2 mb-3">
                    {importResult.imported > 0
                      ? <CheckCircle size={18} className="text-emerald-600" />
                      : <AlertCircle size={18} className="text-red-500" />}
                    <span className="font-semibold text-sm">Importación completada</span>
                  </div>
                  <div className="text-sm space-y-1">
                    <p className="text-emerald-700"><span className="font-bold">{importResult.imported}</span> producto(s) importado(s)</p>
                    {importResult.skipped > 0 && (
                      <p className="text-zinc-500"><span className="font-bold">{importResult.skipped}</span> fila(s) omitida(s)</p>
                    )}
                  </div>
                </div>

                {importResult.errors.length > 0 && (
                  <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 max-h-40 overflow-y-auto">
                    <p className="text-xs font-semibold text-zinc-500 mb-2">Errores:</p>
                    {importResult.errors.map((e, i) => (
                      <p key={i} className="text-xs text-red-600 font-mono">{e}</p>
                    ))}
                  </div>
                )}

                <div className="flex justify-end">
                  <button onClick={closeImportModal} className="px-4 py-2 text-sm bg-zinc-900 hover:bg-zinc-700 text-white rounded-lg font-medium">
                    Cerrar
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-lg">{editing ? 'Editar producto' : 'Nuevo producto'}</h2>
              <button onClick={closeModal}><X size={18} /></button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-xs text-zinc-500">Nombre</label>
                <input className="input" value={form.name ?? ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-zinc-500">SKU</label>
                <input className="input" value={form.sku ?? ''} onChange={e => setForm(f => ({ ...f, sku: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-zinc-500">Unidad</label>
                <select className="input" value={form.unit ?? 'pza'} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}>
                  {UNITS.map(u => <option key={u}>{u}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-zinc-500">Categoría</label>
                <select className="input" value={form.category_id ?? ''} onChange={e => setForm(f => ({ ...f, category_id: Number(e.target.value) || undefined }))}>
                  <option value="">Sin categoría</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-zinc-500">Stock mínimo</label>
                <input type="number" className="input" value={form.min_stock ?? 0} onChange={e => setForm(f => ({ ...f, min_stock: Number(e.target.value) }))} />
              </div>
              <div>
                <label className="text-xs text-zinc-500">Precio costo</label>
                <input type="number" step="0.01" className="input" value={form.cost_price ?? ''} onChange={e => setForm(f => ({ ...f, cost_price: Number(e.target.value) || undefined }))} />
              </div>
              <div>
                <label className="text-xs text-zinc-500">Precio venta</label>
                <input type="number" step="0.01" className="input" value={form.sale_price ?? ''} onChange={e => setForm(f => ({ ...f, sale_price: Number(e.target.value) || undefined }))} />
              </div>
              {editing && (
                <div className="col-span-2 flex items-center gap-2">
                  <input type="checkbox" id="active" checked={form.active ?? true} onChange={e => setForm(f => ({ ...f, active: e.target.checked }))} />
                  <label htmlFor="active" className="text-sm">Activo</label>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button onClick={closeModal} className="px-4 py-2 text-sm text-zinc-600 hover:text-zinc-900">Cancelar</button>
              <button
                onClick={() => save.mutate()}
                disabled={save.isPending}
                className="px-4 py-2 text-sm bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium disabled:opacity-50"
              >
                {save.isPending ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
