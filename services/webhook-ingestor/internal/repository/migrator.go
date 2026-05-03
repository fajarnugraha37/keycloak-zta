package repository

import (
	"context"
	"embed"
	"fmt"
	"log/slog"

	"github.com/golang-migrate/migrate/v4"
	"github.com/golang-migrate/migrate/v4/database/pgx/v5"
	"github.com/golang-migrate/migrate/v4/source/iofs"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/jackc/pgx/v5/stdlib"
)

//go:embed migration/*.sql
var migrationFS embed.FS

type Migrator struct {
	db     *pgxpool.Pool
	dbName string
	schema string
}

func NewMigrator(db *pgxpool.Pool, dbName, schema string) *Migrator {
	return &Migrator{db: db, dbName: dbName, schema: schema}
}

func (m *Migrator) Run(ctx context.Context) error {
	source, err := iofs.New(migrationFS, ".")
	if err != nil {
		return fmt.Errorf("migrate source: %w", err)
	}

	sqlDB := stdlib.OpenDBFromPool(m.db, nil)
	driver, err := pgx.WithInstance(sqlDB, &pgx.Config{
		DatabaseName:    m.dbName,
		SchemaName:      m.schema,
		MigrationsTable: "schema_migrations",
		StatementTimeout: 30,
	})
	if err != nil {
		return fmt.Errorf("migrate driver: %w", err)
	}

	mig, err := migrate.NewWithInstance("iofs", source, m.dbName, driver)
	if err != nil {
		return fmt.Errorf("migrate new: %w", err)
	}

	if err := mig.Up(); err != nil && err != migrate.ErrNoChange {
		return fmt.Errorf("migrate up: %w", err)
	}

	version, dirty, _ := mig.Version()
	slog.Info("migrations complete", "version", version, "dirty", dirty)
	return nil
}
