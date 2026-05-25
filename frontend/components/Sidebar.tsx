'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Package,
  ArrowLeftRight,
  ShoppingCart,
  BarChart2,
  Truck,
  Flame,
} from 'lucide-react'

const nav = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/products', label: 'Productos', icon: Package },
  { href: '/movements', label: 'Movimientos', icon: ArrowLeftRight },
  { href: '/orders', label: 'Órdenes de compra', icon: ShoppingCart },
  { href: '/suppliers', label: 'Proveedores', icon: Truck },
  { href: '/reports', label: 'Reportes', icon: BarChart2 },
]

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="w-60 min-h-screen bg-zinc-900 text-white flex flex-col">
      <div className="flex items-center gap-2 px-6 py-5 border-b border-zinc-700">
        <Flame className="text-orange-400" size={22} />
        <span className="font-bold text-lg tracking-tight">The Fire Spot</span>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-orange-500 text-white'
                  : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <Icon size={18} />
              {label}
            </Link>
          )
        })}
      </nav>
      <div className="px-6 py-4 border-t border-zinc-700 text-xs text-zinc-500">
        Global Supplier © 2025
      </div>
    </aside>
  )
}
