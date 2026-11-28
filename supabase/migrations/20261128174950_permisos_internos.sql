-- Endurecimiento: los esquemas internos de cola y cron no son alcanzables por roles de la API.
revoke all on schema pgmq from anon, authenticated;
revoke all on all tables in schema pgmq from anon, authenticated;
revoke all on all sequences in schema pgmq from anon, authenticated;
revoke all on schema cron from anon, authenticated;
