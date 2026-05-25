# Stock-it — The Fire Spot

Sistema de inventario interno para The Fire Spot / Global Supplier.

## Stack

- **Frontend**: Next.js 15 + Tailwind CSS (`localhost:3000`)
- **Backend**: Go + Gin + sqlx (`localhost:8080`)
- **DB**: PostgreSQL 16

## Levantar en desarrollo

```bash
cp .env.example .env   # solo la primera vez
docker compose up -d
```

Las migraciones corren automáticamente al iniciar el backend.

## Levantar frontend en modo dev (hot reload)

```bash
cd frontend
npm install
npm run dev
```

El backend y la DB siguen corriendo en Docker; el frontend apunta a `localhost:8080` por defecto.

## Módulos

| Módulo | Descripción |
|---|---|
| Dashboard | KPIs, gráficas de movimientos, alertas de stock bajo |
| Productos | CRUD con SKU, categoría, unidad, precios, stock mínimo |
| Movimientos | Entradas, salidas y ajustes con historial |
| Órdenes de compra | Crear OC, cambiar estado (borrador → enviada → recibida). Al recibir se generan entradas automáticas. |
| Proveedores | CRUD de proveedores |
| Reportes | Filtro de movimientos por fecha y tipo con totales |
