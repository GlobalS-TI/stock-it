package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/globalsupplier/stock-it/internal/models"
	"github.com/jmoiron/sqlx"
)

type CategoryHandler struct{ db *sqlx.DB }

func NewCategoryHandler(db *sqlx.DB) *CategoryHandler {
	return &CategoryHandler{db: db}
}

func (h *CategoryHandler) List(c *gin.Context) {
	cats := []models.Category{}
	if err := h.db.Select(&cats, `SELECT * FROM categories ORDER BY name`); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, cats)
}

func (h *CategoryHandler) Create(c *gin.Context) {
	var body struct {
		Name string `json:"name" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	var cat models.Category
	err := h.db.QueryRowx(`INSERT INTO categories (name) VALUES ($1) RETURNING *`, body.Name).StructScan(&cat)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, cat)
}

func (h *CategoryHandler) Delete(c *gin.Context) {
	id := c.Param("id")
	if _, err := h.db.Exec(`DELETE FROM categories WHERE id=$1`, id); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.Status(http.StatusNoContent)
}
