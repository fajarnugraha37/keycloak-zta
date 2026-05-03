-- =============================================================================
-- PostgreSQL Initialization: Databases & Users
-- =============================================================================

-- Keycloak DB
CREATE USER keycloak_user WITH PASSWORD 'keycloak_pass';
CREATE DATABASE keycloak_db OWNER keycloak_user;
GRANT ALL PRIVILEGES ON DATABASE keycloak_db TO keycloak_user;

-- Application DB
CREATE USER zta_user WITH PASSWORD 'zta_pass';
CREATE DATABASE zta_db OWNER zta_user;
GRANT ALL PRIVILEGES ON DATABASE zta_db TO zta_user;
