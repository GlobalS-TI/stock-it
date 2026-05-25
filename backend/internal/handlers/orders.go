package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/globalsupplier/stock-it/internal/models"
	"github.com/jmoiron/sqlx"
)

type OrderHandler struct{ db *sqlx.DB }

func NewOrderHandler(db *sqlx.DB) *OrderHandler {
	return &OrderHandler{db: db}
}

func (h *OrderHandler) List(c *gin.Context) {
	orders := []models.PurchaseOrder{}
	err := h.db.Select(&orders, `
		SELECT po.*, s.name AS supplier_name
		FROM purchase_orders po
		LEFT JOIN suppliers s ON s.id = po.supplier_id
		ORDER BY po.created_at DESC
	`)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, orders)
}

func (h *OrderHandler) Get(c *gin.Context) {
	var o models.PurchaseOrder
	err := h.db.Get(&o, `
		SELECT po.*, s.name AS supplier_name
		FROM purchase_orders po
		LEFT JOIN suppliers s ON s.id = po.supplier_id
		WHERE po.id=$1`, c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "no encontrada"})
		return
	}
	if err := h.db.Select(&o.Items, `
		SELECT oi.*, p.name AS product_name
		FROM purchase_order_items oi
		JOIN products p ON p.id = oi.product_id
		WHERE oi.order_id=$1`, o.ID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, o)
}

func (h *OrderHandler) Create(c *gin.Context) {
	var payload struct {
		models.PurchaseOrder
		Items []models.PurchaseOrderItem `json:"items"`
	}
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	tx, err := h.db.Beginx()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer tx.Rollback()

	var o models.PurchaseOrder
	if err := tx.QueryRowx(
		`INSERT INTO purchase_orders (supplier_id,notes,created_by) VALUES ($1,$2,$3) RETURNING *`,
		payload.SupplierID, payload.Notes, payload.CreatedBy,
	).StructScan(&o); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	for _, item := range payload.Items {
		var oi models.PurchaseOrderItem
		if err := tx.QueryRowx(
			`INSERT INTO purchase_order_items (order_id,product_id,quantity,unit_price) VALUES ($1,$2,$3,$4) RETURNING *`,
			o.ID, item.ProductID, item.Quantity, item.UnitPrice,
		).StructScan(&oi); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		o.Items = append(o.Items, oi)
	}

	if err := tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, o)
}

func (h *OrderHandler) UpdateStatus(c *gin.Context) {
	var body struct {
		Status string `json:"status" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	tx, err := h.db.Beginx()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer tx.Rollback()

	var o models.PurchaseOrder
	if err := tx.QueryRowx(
		`UPDATE purchase_orders SET status=$1 WHERE id=$2 RETURNING *`,
		body.Status, c.Param("id"),
	).StructScan(&o); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// When received: auto-generate entry movements for each item
	if body.Status == "received" {
		var items []models.PurchaseOrderItem
		if err := tx.Select(&items, `SELECT * FROM purchase_order_items WHERE order_id=$1`, o.ID); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		for _, item := range items {
			ref := "OC-" + c.Param("id")
			if _, err := tx.Exec(
				`INSERT INTO movements (product_id,type,quantity,reference,created_by) VALUES ($1,'entry',$2,$3,'sistema')`,
				item.ProductID, item.Quantity, ref,
			); err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
				return
			}
			if _, err := tx.Exec(
				`UPDATE products SET current_stock=current_stock+$1 WHERE id=$2`,
				item.Quantity, item.ProductID,
			); err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
				return
			}
		}
	}

	if err := tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, o)
}
