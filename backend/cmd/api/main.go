package main

import (
	"fmt"
	"log"
	"os"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/globalsupplier/stock-it/internal/db"
	"github.com/globalsupplier/stock-it/internal/handlers"
)

func main() {
	conn := db.Connect()
	defer conn.Close()

	dsn := fmt.Sprintf(
		"postgres://%s:%s@%s:%s/%s?sslmode=disable",
		os.Getenv("DB_USER"), os.Getenv("DB_PASSWORD"),
		os.Getenv("DB_HOST"), os.Getenv("DB_PORT"),
		os.Getenv("DB_NAME"),
	)
	db.RunMigrations(dsn)

	r := gin.Default()
	r.Use(cors.New(cors.Config{
		AllowOrigins: []string{"*"},
		AllowMethods: []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders: []string{"Content-Type"},
	}))

	cat := handlers.NewCategoryHandler(conn)
	sup := handlers.NewSupplierHandler(conn)
	prod := handlers.NewProductHandler(conn)
	mov := handlers.NewMovementHandler(conn)
	ord := handlers.NewOrderHandler(conn)
	rep := handlers.NewReportHandler(conn)
	imp := handlers.NewImportHandler(conn)

	api := r.Group("/api/v1")
	{
		api.GET("/categories", cat.List)
		api.POST("/categories", cat.Create)
		api.DELETE("/categories/:id", cat.Delete)

		api.GET("/suppliers", sup.List)
		api.GET("/suppliers/:id", sup.Get)
		api.POST("/suppliers", sup.Create)
		api.PUT("/suppliers/:id", sup.Update)
		api.DELETE("/suppliers/:id", sup.Delete)

		api.GET("/products", prod.List)
		api.GET("/products/:id", prod.Get)
		api.POST("/products", prod.Create)
		api.PUT("/products/:id", prod.Update)
		api.DELETE("/products/:id", prod.Delete)
		api.GET("/products/alerts/low-stock", prod.LowStock)
		api.POST("/products/import", imp.ImportProducts)

		api.GET("/movements", mov.List)
		api.POST("/movements", mov.Create)

		api.GET("/orders", ord.List)
		api.GET("/orders/:id", ord.Get)
		api.POST("/orders", ord.Create)
		api.PATCH("/orders/:id/status", ord.UpdateStatus)

		api.GET("/reports/dashboard", rep.Dashboard)
		api.GET("/reports/movements", rep.Movements)
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Printf("API corriendo en :%s", port)
	r.Run(":" + port)
}
