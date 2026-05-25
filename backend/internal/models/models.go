package models

import "time"

type Category struct {
	ID        int       `db:"id" json:"id"`
	Name      string    `db:"name" json:"name"`
	CreatedAt time.Time `db:"created_at" json:"created_at"`
}

type Supplier struct {
	ID        int       `db:"id" json:"id"`
	Name      string    `db:"name" json:"name"`
	Contact   *string   `db:"contact" json:"contact"`
	Phone     *string   `db:"phone" json:"phone"`
	Email     *string   `db:"email" json:"email"`
	Notes     *string   `db:"notes" json:"notes"`
	CreatedAt time.Time `db:"created_at" json:"created_at"`
	UpdatedAt time.Time `db:"updated_at" json:"updated_at"`
}

type Product struct {
	ID           int       `db:"id" json:"id"`
	SKU          string    `db:"sku" json:"sku"`
	Name         string    `db:"name" json:"name"`
	CategoryID   *int      `db:"category_id" json:"category_id"`
	CategoryName *string   `db:"category_name" json:"category_name"`
	Unit         string    `db:"unit" json:"unit"`
	MinStock     int       `db:"min_stock" json:"min_stock"`
	CurrentStock int       `db:"current_stock" json:"current_stock"`
	CostPrice    *float64  `db:"cost_price" json:"cost_price"`
	SalePrice    *float64  `db:"sale_price" json:"sale_price"`
	Active       bool      `db:"active" json:"active"`
	CreatedAt    time.Time `db:"created_at" json:"created_at"`
	UpdatedAt    time.Time `db:"updated_at" json:"updated_at"`
}

type Movement struct {
	ID          int       `db:"id" json:"id"`
	ProductID   int       `db:"product_id" json:"product_id"`
	ProductName *string   `db:"product_name" json:"product_name"`
	Type        string    `db:"type" json:"type"`
	Quantity    int       `db:"quantity" json:"quantity"`
	Notes       *string   `db:"notes" json:"notes"`
	Reference   *string   `db:"reference" json:"reference"`
	CreatedBy   string    `db:"created_by" json:"created_by"`
	CreatedAt   time.Time `db:"created_at" json:"created_at"`
}

type PurchaseOrder struct {
	ID         int                 `db:"id" json:"id"`
	SupplierID *int                `db:"supplier_id" json:"supplier_id"`
	Supplier   *string             `db:"supplier_name" json:"supplier_name"`
	Status     string              `db:"status" json:"status"`
	Notes      *string             `db:"notes" json:"notes"`
	CreatedBy  string              `db:"created_by" json:"created_by"`
	CreatedAt  time.Time           `db:"created_at" json:"created_at"`
	UpdatedAt  time.Time           `db:"updated_at" json:"updated_at"`
	Items      []PurchaseOrderItem `db:"-" json:"items,omitempty"`
}

type PurchaseOrderItem struct {
	ID          int      `db:"id" json:"id"`
	OrderID     int      `db:"order_id" json:"order_id"`
	ProductID   int      `db:"product_id" json:"product_id"`
	ProductName *string  `db:"product_name" json:"product_name"`
	Quantity    int      `db:"quantity" json:"quantity"`
	UnitPrice   *float64 `db:"unit_price" json:"unit_price"`
}

type StockAlert struct {
	ProductID    int    `db:"id" json:"product_id"`
	SKU          string `db:"sku" json:"sku"`
	Name         string `db:"name" json:"name"`
	CurrentStock int    `db:"current_stock" json:"current_stock"`
	MinStock     int    `db:"min_stock" json:"min_stock"`
}
