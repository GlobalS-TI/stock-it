package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/globalsupplier/stock-it/internal/models"
	"github.com/jmoiron/sqlx"
)

type MovementHandler struct{ db *sqlx.DB }

func NewMovementHandler(db *sqlx.DB) *MovementHandler {
	return &MovementHandler{db: db}
}

func (h *MovementHandler) List(c *gin.Context) {
	query := `
		SELECT m.*, p.name AS product_name
		FROM movements m
		JOIN products p ON p.id = m.product_id
	`
	args := []interface{}{}
	where := ` WHERE 1=1`

	if pid := c.Query("product_id"); pid != "" {
		where += ` AND m.product_id=$1`
		args = append(args, pid)
	}
	query += where + ` ORDER BY m.created_at DESC LIMIT 200`

	movements := []models.Movement{}
	if err := h.db.Select(&movements, query, args...); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, movements)
}

func (h *MovementHandler) Create(c *gin.Context) {
	var m models.Movement
	if err := c.ShouldBindJSON(&m); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if m.Quantity == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "quantity no puede ser 0"})
		return
	}

	tx, err := h.db.Beginx()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer tx.Rollback()

	if err := tx.QueryRowx(
		`INSERT INTO movements (product_id,type,quantity,notes,reference,created_by)
		 VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
		m.ProductID, m.Type, m.Quantity, m.Notes, m.Reference, m.CreatedBy,
	).StructScan(&m); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	delta := m.Quantity
	if m.Type == "exit" {
		delta = -delta
	}
	if _, err := tx.Exec(
		`UPDATE products SET current_stock = current_stock + $1 WHERE id=$2`,
		delta, m.ProductID,
	); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	if err := tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, m)
}
