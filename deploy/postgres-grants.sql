-- Run in the dedicated Ilmhona database as its administrator.
-- Create ilmhona_app and ilmhona_backup with LOGIN and provision their
-- credentials externally. Run again after migrations that add objects.
BEGIN;
REVOKE CONNECT, TEMPORARY ON DATABASE :"DBNAME" FROM PUBLIC;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT CONNECT ON DATABASE :"DBNAME" TO ilmhona_app, ilmhona_backup;
GRANT USAGE ON SCHEMA public TO ilmhona_app, ilmhona_backup;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ilmhona_app;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO ilmhona_app;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO ilmhona_backup;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO ilmhona_backup;
COMMIT;
