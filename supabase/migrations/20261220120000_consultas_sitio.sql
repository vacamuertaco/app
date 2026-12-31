-- VM1-T104: Contacto del sitio. Guardar la consulta y avisar por email.
--
-- Qué hace
--   1. `consulta_sitio`: las consultas del formulario de /contacto, con número C-00001. RLS activa, sin
--      políticas y sin permisos para ningún rol de la API: se escribe solo por la función de abajo. No
--      guarda IP ni user agent.
--   2. `consulta_sitio_crear()`: única puerta de alta (solo service_role: el servidor ya validó reCAPTCHA
--      y límites). En la misma transacción encola el aviso al equipo en la cola `emails` con el mensaje
--      mínimo {tipo, consulta_id}: sin datos personales. Si el email falla, la consulta ya está guardada
--      y el mensaje se reintenta.
--   3. `email_cola_leer()` aprende el tipo `consulta_sitio`. A quién se le escribe lo decide la app.
--
-- Fuera de alcance: bandeja en el BackOffice y email de confirmación a quien consulta.
--
-- No se aplica a ningún entorno desde acá: la aplica quien revisa el PR (staging, luego producción).

-- ---------------------------------------------------------------------------------------------
-- 1. Consultas
-- ---------------------------------------------------------------------------------------------
create table public.consulta_sitio (
  id           bigint generated always as identity primary key,
  -- C-00001 (mínimo 5 dígitos, sin cortar).
  codigo       text not null generated always as ('C-' || lpad(id::text, greatest(5, char_length(id::text)), '0')) stored unique,
  nombre       text not null check (char_length(btrim(nombre)) between 1 and 120),
  email        text not null check (char_length(email) <= 254 and email = lower(email)
                                    and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'),
  -- Las opciones del selector (MOTIVOS_CONTACTO en packages/validacion), tal cual el diseño.
  motivo       text not null check (motivo in ('Consulta general', 'Problema con mi cuenta', 'Pagos y facturación',
                                               'Problema con un aviso mío', 'Prensa', 'Otro')),
  -- Lo que escribió la persona: no tiene que existir como aviso.
  codigo_aviso text check (codigo_aviso is null or (char_length(codigo_aviso) <= 20 and codigo_aviso ~ '^[A-Z0-9-]+$')),
  mensaje      text not null check (char_length(btrim(mensaje)) between 1 and 2000),
  creado_en    timestamptz not null default now()
);
comment on table public.consulta_sitio is
  'Consultas del formulario de Contacto del sitio. Se escribe solo por consulta_sitio_crear(). Sin IP ni user agent.';

-- Para la bandeja futura (paginación por cursor) y el borrado por antigüedad.
create index consulta_sitio_creado_idx on public.consulta_sitio (creado_en desc, id desc);

alter table public.consulta_sitio enable row level security;
revoke all on public.consulta_sitio from public, anon, authenticated, service_role;

-- ---------------------------------------------------------------------------------------------
-- 2. Alta (la única puerta)
-- ---------------------------------------------------------------------------------------------
-- resultado: ok | datos.
create or replace function public.consulta_sitio_crear(
  p_nombre       text,
  p_email        text,
  p_motivo       text,
  p_codigo_aviso text,
  p_mensaje      text
)
returns table (resultado text, codigo text)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_id     bigint;
  v_codigo text;
begin
  begin
    insert into public.consulta_sitio as c (nombre, email, motivo, codigo_aviso, mensaje)
    values (btrim(p_nombre), lower(btrim(p_email)), p_motivo,
            nullif(upper(btrim(coalesce(p_codigo_aviso, ''))), ''), btrim(p_mensaje))
    returning c.id, c.codigo into v_id, v_codigo;
  exception
    when check_violation or not_null_violation then
      return query select 'datos'::text, null::text; return;
  end;
  -- Si no se puede encolar, falla todo: mejor que la persona reintente a guardar algo que nadie va a ver.
  perform pgmq.send('emails', jsonb_build_object('tipo', 'consulta_sitio', 'consulta_id', v_id), 0);
  return query select 'ok'::text, v_codigo;
end;
$$;
comment on function public.consulta_sitio_crear(text, text, text, text, text) is
  'Alta de una consulta del sitio y aviso en la cola de emails. Solo service_role.';
revoke execute on function public.consulta_sitio_crear(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.consulta_sitio_crear(text, text, text, text, text) to service_role;

-- ---------------------------------------------------------------------------------------------
-- 3. Cola de emails: tipo nuevo (el resto de la función queda como estaba)
-- ---------------------------------------------------------------------------------------------
create or replace function public.email_cola_leer(p_cantidad integer default 50, p_segundos integer default 300)
returns table (msg_id bigint, intentos integer, tipo text, datos jsonb)
language plpgsql
security definer
set search_path = ''
as $$
begin
  return query
  select m.msg_id,
         m.read_ct,
         m.message ->> 'tipo',
         case m.message ->> 'tipo'
           when 'simple_por_vencer' then (
             select jsonb_build_object(
               'aviso_id', a.id,
               'codigo', a.codigo,
               'titulo', a.titulo,
               'vence_en', a.vence_en,
               'email', u.email,
               'nombre', an.nombre_visible)
             from public.aviso a
             join public.anunciante an on an.id = a.anunciante_id
             join auth.users u on u.id = a.anunciante_id
             where a.id = (m.message ->> 'aviso_id')::bigint
               and a.estado = 'activa'
               and a.vence_en = (m.message ->> 'vence_en')::timestamptz
               and a.vence_en > now()
               and u.email is not null)
           -- Al anunciante: a la casilla de contacto del aviso (nunca se publica).
           when 'contacto_nuevo' then (
             select jsonb_build_object(
               'contacto_id', c.id,
               'destinatario', a.contacto_email,
               'anunciante', an.nombre_visible,
               'titulo', a.titulo,
               'codigo', a.codigo,
               'medio', c.medio,
               'nombre', c.nombre,
               'email', c.email,
               'telefono', c.telefono,
               'mensaje', c.mensaje,
               'con_cv', c.cv_ruta is not null,
               'respuestas', coalesce((
                 select jsonb_agg(jsonb_build_object('pregunta', r.pregunta, 'respuesta', r.respuesta) order by r.orden)
                 from public.contacto_respuesta r where r.contacto_id = c.id), '[]'::jsonb))
             from public.contacto c
             join public.aviso a on a.id = c.aviso_id
             join public.anunciante an on an.id = a.anunciante_id
             where c.id = (m.message ->> 'contacto_id')::bigint and a.contacto_email is not null)
           -- A quien contactó: confirmación. Sin el nombre que escribió (ni en el HTML, ni en el texto, ni como
           -- nombre del destinatario): solo el correo.
           when 'contacto_confirmacion' then (
             select jsonb_build_object(
               'contacto_id', c.id,
               'destinatario', c.email,
               'titulo', a.titulo,
               'codigo', a.codigo,
               'medio', c.medio,
               'aviso_id', a.id,
               'slug', a.slug)
             from public.contacto c
             join public.aviso a on a.id = c.aviso_id
             where c.id = (m.message ->> 'contacto_id')::bigint)
           -- Consulta del sitio (T104): al equipo.
           when 'consulta_sitio' then (
             select jsonb_build_object(
               'consulta_id', q.id,
               'codigo', q.codigo,
               'motivo', q.motivo,
               'codigo_aviso', q.codigo_aviso,
               'nombre', q.nombre,
               'email', q.email,
               'mensaje', q.mensaje)
             from public.consulta_sitio q
             where q.id = (m.message ->> 'consulta_id')::bigint)
         end
  from pgmq.read('emails', greatest(30, least(coalesce(p_segundos, 300), 3600)),
                 greatest(1, least(coalesce(p_cantidad, 50), 100))) m;
end;
$$;
revoke execute on function public.email_cola_leer(integer, integer) from public, anon, authenticated;
grant execute on function public.email_cola_leer(integer, integer) to service_role;
