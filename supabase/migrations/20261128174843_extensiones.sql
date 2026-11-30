-- Extensiones de la plataforma. Idempotente.
create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists pg_jsonschema with schema extensions;
create extension if not exists pg_cron;
create extension if not exists pgmq;
