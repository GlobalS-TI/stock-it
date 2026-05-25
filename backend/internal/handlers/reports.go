package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/jmoiron/sqlx"
)

type ReportHandler struct{ db *sqlx.DB }

func NewReportHandler(db *sqlx.DB) *ReportHandler {
	return &ReportHandler{db: db}
}

type StockSummary struct {
	TotalProducts  int     `db:"total_products" json:"total_products"`
	TotalUnits     int     `db:"total_units" json:"total_units"`
	LowStockCount  int     `db:"low_stock_count" json:"low_stock_count"`
	StockValue     float64 `db:"stock_value" json:"stock_value"`
}

type MovementSummary struct {
	Period   string `db:"period" json:"period"`
	Entries  int    `db:"entries" json:"entries"`
	Exits    int    `db:"exits" json:"exits"`
}

type CategoryStock struct {
	Category string `db:"category" json:"category"`
	Products int    `db:"products" json:"products"`
	Units    int    `db:"units" json:"units"`
}

func (h *ReportHandler) Dashboard(c *gin.Context) {
	var summary StockSummary
	h.db.Get(&summary, `
		SELECT
			COUNT(*) FILTER (WHERE active) AS total_products,
			COALESCE(SUM(current_stock) FILTER (WHERE active), 0) AS total_units,
			COUNT(*) FILTER (WHERE active AND current_stock <= min_stock) AS low_stock_count,
			COALESCE(SUM(current_stock * COALESCE(cost_price,0)) FILTER (WHERE active), 0) AS stock_value
		FROM products
	`)

	byCategory := []CategoryStock{}
	h.db.Select(&byCategory, `
		SELECT COALESCE(c.name,'Sin categoría') AS category, COUNT(p.id) AS products, SUM(p.current_stock) AS units
		FROM products p
		LEFT JOIN categories c ON c.id = p.category_id
		WHERE p.active = TRUE
		GROUP BY c.name ORDER BY units DESC
	`)

	movementsByDay := []MovementSummary{}
	h.db.Select(&movementsByDay, `
		SELECT TO_CHAR(created_at,'YYYY-MM-DD') AS period,
			COUNT(*) FILTER (WHERE type='entry') AS entries,
			COUNT(*) FILTER (WHERE type='exit') AS exits
		FROM movements
		WHERE created_at >= NOW() - INTERVAL '30 days'
		GROUP BY period ORDER BY period
	`)

	c.JSON(http.StatusOK, gin.H{
		"summary":          summary,
		"by_category":      byCategory,
		"movements_30_days": movementsByDay,
	})
}

func (h *ReportHandler) Movements(c *gin.Context) {
	from := c.DefaultQuery("from", "2000-01-01")
	to := c.DefaultQuery("to", "2099-12-31")
	mvType := c.Query("type")

	query := `
		SELECT m.*, p.name AS product_name
		FROM movements m
		JOIN products p ON p.id = m.product_id
		WHERE m.created_at::date BETWEEN $1 AND $2
	`
	args := []interface{}{from, to}
	if mvType != "" {
		query += ` AND m.type=$3`
		args = append(args, mvType)
	}
	query += ` ORDER BY m.created_at DESC`

	rows, err := h.db.Queryx(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	result := []map[string]interface{}{}
	for rows.Next() {
		row := make(map[string]interface{})
		if err := rows.MapScan(row); err == nil {
			result = append(result, row)
		}
	}
	c.JSON(http.StatusOK, result)
}
