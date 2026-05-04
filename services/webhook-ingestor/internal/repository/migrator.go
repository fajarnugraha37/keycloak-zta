package repository

import (
	"context"
	"database/sql"
	"embed"
	"fmt"
	"log/slog"

	"github.com/golang-migrate/migrate/v4"
	pgxdriver "github.com/golang-migrate/migrate/v4/database/pgx/v5"
	"github.com/golang-migrate/migrate/v4/source/iofs"

	_ "github.com/jackc/pgx/v5/stdlib"
)

//go:embed migration/*.sql
var migrationFS embed.FS

type Migrator struct {
	dbURL  string
	dbName string
	schema string
}

func NewMigrator(dbURL, dbName, schema string) *Migrator {
	return &Migrator{dbURL: dbURL, dbName: dbName, schema: schema}
}

func (m *Migrator) Run(ctx context.Context) error {
	source, err := iofs.New(migrationFS, "migration")
	if err != nil {
		return fmt.Errorf("migrate source: %w", err)
	}

	sqlDB, err := sql.Open("pgx", m.dbURL)
	if err != nil {
		return fmt.Errorf("open db: %w", err)
	}
	defer sqlDB.Close()

	sqlDB.SetMaxOpenConns(1)
	sqlDB.SetMaxIdleConns(1)

	if err := sqlDB.PingContext(ctx); err != nil {
		return fmt.Errorf("ping db: %w", err)
	}

	driver, err := pgxdriver.WithInstance(sqlDB, &pgxdriver.Config{
		DatabaseName:     m.dbName,
		SchemaName:       m.schema,
		MigrationsTable:  "schema_migrations",
		StatementTimeout: 30,
	})
	if err != nil {
		return fmt.Errorf("migrate driver: %w", err)
	}

	mig, err := migrate.NewWithInstance("iofs", source, m.dbName, driver)
	if err != nil {
		return fmt.Errorf("migrate new: %w", err)
	}

	if version, dirty, err := mig.Version(); err == nil && dirty {
		slog.Warn("dirty database state detected, forcing clean version", "version", version)
		if err := mig.Force(int(version)); err != nil {
			return fmt.Errorf("migrate force: %w", err)
		}
	}

	if err := mig.Up(); err != nil && err != migrate.ErrNoChange {
		return fmt.Errorf("migrate up: %w", err)
	}

	srcErr, dbErr := mig.Close()
	if srcErr != nil {
		slog.Warn("migrate source close error", "error", srcErr)
	}
	if dbErr != nil {
		slog.Warn("migrate db close error", "error", dbErr)
	}

	version, dirty, _ := mig.Version()
	slog.Info("migrations complete", "version", version, "dirty", dirty)
	return nil
}
