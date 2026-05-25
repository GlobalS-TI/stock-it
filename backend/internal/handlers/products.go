package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/globalsupplier/stock-it/internal/models"
	"github.com/jmoiron/sqlx"
)

type ProductHandler struct{ db *sqlx.DB }

func NewProductHandler(db *sqlx.DB) *ProductHandler {
	return &ProductHandler{db: db}
}

const productSelect = `
	SELECT p.*, c.name AS category_name
	FROM products p
	LEFT JOIN categories c ON c.id = p.category_id
`

func (h *ProductHandler) List(c *gin.Context) {
	query := productSelect + ` WHERE p.active = TRUE ORDER BY p.name`
	if c.Query("all") == "true" {
		query = productSelect + ` ORDER BY p.name`
	}
	products := []models.Product{}
	if err := h.db.Select(&products, query); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, products)
}

func (h *ProductHandler) Get(c *gin.Context) {
	var p models.Product
	if err := h.db.Get(&p, productSelect+` WHERE p.id=$1`, c.Param("id")); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "no encontrado"})
		return
	}
	c.JSON(http.StatusOK, p)
}

func (h *ProductHandler) Create(c *gin.Context) {
	var p models.Product
	if err := c.ShouldBindJSON(&p); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	err := h.db.QueryRowx(
		`INSERT INTO products (sku,name,category_id,unit,min_stock,cost_price,sale_price)
		 VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
		p.SKU, p.Name, p.CategoryID, p.Unit, p.MinStock, p.CostPrice, p.SalePrice,
	).StructScan(&p)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, p)
}

func (h *ProductHandler) Update(c *gin.Context) {
	var p models.Product
	if err := c.ShouldBindJSON(&p); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	err := h.db.QueryRowx(
		`UPDATE products SET sku=$1,name=$2,category_id=$3,unit=$4,min_stock=$5,cost_price=$6,sale_price=$7,active=$8
		 WHERE id=$9 RETURNING *`,
		p.SKU, p.Name, p.CategoryID, p.Unit, p.MinStock, p.CostPrice, p.SalePrice, p.Active, c.Param("id"),
	).StructScan(&p)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, p)
}

func (h *ProductHandler) Delete(c *gin.Context) {
	if _, err := h.db.Exec(`UPDATE products SET active=FALSE WHERE id=$1`, c.Param("id")); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.Status(http.StatusNoContent)
}

func (h *ProductHandler) LowStock(c *gin.Context) {
	alerts := []models.StockAlert{}
	err := h.db.Select(&alerts,
		`SELECT id, sku, name, current_stock, min_stock FROM products
		 WHERE active=TRUE AND current_stock <= min_stock ORDER BY current_stock`)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, alerts)
}
