package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/globalsupplier/stock-it/internal/models"
	"github.com/jmoiron/sqlx"
)

type SupplierHandler struct{ db *sqlx.DB }

func NewSupplierHandler(db *sqlx.DB) *SupplierHandler {
	return &SupplierHandler{db: db}
}

func (h *SupplierHandler) List(c *gin.Context) {
	suppliers := []models.Supplier{}
	if err := h.db.Select(&suppliers, `SELECT * FROM suppliers ORDER BY name`); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, suppliers)
}

func (h *SupplierHandler) Get(c *gin.Context) {
	var s models.Supplier
	if err := h.db.Get(&s, `SELECT * FROM suppliers WHERE id=$1`, c.Param("id")); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "no encontrado"})
		return
	}
	c.JSON(http.StatusOK, s)
}

func (h *SupplierHandler) Create(c *gin.Context) {
	var s models.Supplier
	if err := c.ShouldBindJSON(&s); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	err := h.db.QueryRowx(
		`INSERT INTO suppliers (name,contact,phone,email,notes) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
		s.Name, s.Contact, s.Phone, s.Email, s.Notes,
	).StructScan(&s)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, s)
}

func (h *SupplierHandler) Update(c *gin.Context) {
	var s models.Supplier
	if err := c.ShouldBindJSON(&s); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	err := h.db.QueryRowx(
		`UPDATE suppliers SET name=$1,contact=$2,phone=$3,email=$4,notes=$5 WHERE id=$6 RETURNING *`,
		s.Name, s.Contact, s.Phone, s.Email, s.Notes, c.Param("id"),
	).StructScan(&s)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, s)
}

func (h *SupplierHandler) Delete(c *gin.Context) {
	if _, err := h.db.Exec(`DELETE FROM suppliers WHERE id=$1`, c.Param("id")); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.Status(http.StatusNoContent)
}
