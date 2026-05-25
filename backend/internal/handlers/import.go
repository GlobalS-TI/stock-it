package handlers

import (
	"encoding/csv"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/jmoiron/sqlx"
)

type ImportHandler struct{ db *sqlx.DB }

func NewImportHandler(db *sqlx.DB) *ImportHandler {
	return &ImportHandler{db: db}
}

type ImportResult struct {
	Imported int      `json:"imported"`
	Skipped  int      `json:"skipped"`
	Errors   []string `json:"errors"`
}

// findOrCreateCategory returns a category ID by name, creating it if it doesn't exist.
func findOrCreateCategory(db *sqlx.DB, name string) (int, error) {
	name = strings.TrimSpace(name)
	if name == "" {
		return 0, nil
	}
	var id int
	err := db.Get(&id, `SELECT id FROM categories WHERE LOWER(name)=LOWER($1)`, name)
	if err == nil {
		return id, nil
	}
	err = db.QueryRow(`INSERT INTO categories (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name=EXCLUDED.name RETURNING id`, name).Scan(&id)
	return id, err
}

func (h *ImportHandler) ImportProducts(c *gin.Context) {
	file, _, err := c.Request.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "archivo requerido"})
		return
	}
	defer file.Close()

	reader := csv.NewReader(file)
	reader.TrimLeadingSpace = true

	headers, err := reader.Read()
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "CSV inválido"})
		return
	}

	// Normalize headers
	col := map[string]int{}
	for i, h := range headers {
		col[strings.ToLower(strings.TrimSpace(h))] = i
	}

	required := []string{"sku", "nombre"}
	for _, r := range required {
		if _, ok := col[r]; !ok {
			c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("columna requerida faltante: %s", r)})
			return
		}
	}

	result := ImportResult{Errors: []string{}}
	rowNum := 1

	for {
		rowNum++
		row, err := reader.Read()
		if err == io.EOF {
			break
		}
		if err != nil {
			result.Errors = append(result.Errors, fmt.Sprintf("fila %d: error de lectura", rowNum))
			result.Skipped++
			continue
		}

		get := func(key string) string {
			if i, ok := col[key]; ok && i < len(row) {
				return strings.TrimSpace(row[i])
			}
			return ""
		}

		sku := get("sku")
		name := get("nombre")
		if sku == "" || name == "" {
			result.Errors = append(result.Errors, fmt.Sprintf("fila %d: sku y nombre son requeridos", rowNum))
			result.Skipped++
			continue
		}

		unit := get("unidad")
		if unit == "" {
			unit = "pza"
		}

		minStock := 0
		if v := get("stock_minimo"); v != "" {
			if n, err := strconv.Atoi(v); err == nil {
				minStock = n
			}
		}

		var costPrice *float64
		if v := get("precio_costo"); v != "" {
			if f, err := strconv.ParseFloat(v, 64); err == nil {
				costPrice = &f
			}
		}

		var salePrice *float64
		if v := get("precio_venta"); v != "" {
			if f, err := strconv.ParseFloat(v, 64); err == nil {
				salePrice = &f
			}
		}

		var catID *int
		if catName := get("categoria"); catName != "" {
			id, err := findOrCreateCategory(h.db, catName)
			if err == nil && id != 0 {
				catID = &id
			}
		}

		_, err = h.db.Exec(`
			INSERT INTO products (sku, name, category_id, unit, min_stock, cost_price, sale_price)
			VALUES ($1,$2,$3,$4,$5,$6,$7)
			ON CONFLICT (sku) DO UPDATE SET
				name=EXCLUDED.name,
				category_id=EXCLUDED.category_id,
				unit=EXCLUDED.unit,
				min_stock=EXCLUDED.min_stock,
				cost_price=EXCLUDED.cost_price,
				sale_price=EXCLUDED.sale_price`,
			sku, name, catID, unit, minStock, costPrice, salePrice,
		)
		if err != nil {
			result.Errors = append(result.Errors, fmt.Sprintf("fila %d (%s): %s", rowNum, sku, err.Error()))
			result.Skipped++
			continue
		}
		result.Imported++
	}

	c.JSON(http.StatusOK, result)
}
