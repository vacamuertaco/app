-- VM1-T61 + VM1-T62 (Fase 5): consultas a los avisos y postulaciones a empleos con CV.
--
-- Qué hace
--   1. `contacto` y `contacto_respuesta`: cada formulario enviado (consulta de Inmuebles, Vehículos y
--      Servicios; postulación de Empleos) es un contacto (DA-24). RLS activa: el anunciante ve solo
--      los de sus avisos, anon no ve nada y nadie escribe con la clave pública.
--   2. `contacto_crear()`: única puerta de alta (SECURITY DEFINER, solo service_role, o sea el
--      servidor). Revisa que el aviso esté activo, que no redirija a la web de la empresa, que
--      estén el CV y todas las respuestas que el aviso pide, evita duplicados y encola los emails
--      (al anunciante siempre; a quien contacta solo mientras no se pase el tope diario de
--      confirmaciones) en la cola `emails` sin datos personales. El email de confirmación no lleva
--      el nombre que escribió la persona: ni se encola ni se lee.
--   3. `contacto_cv_ruta()`: el dueño del aviso obtiene la ruta de un CV (para firmar la descarga
--      desde el servidor, la usa el PR 5B).
--   4. `email_cola_leer()` aprende los tipos `contacto_nuevo` y `contacto_confirmacion`.
--   5. Bucket privado `cv` (5 MiB; PDF, DOC y DOCX). Sin políticas: nadie lo lee ni escribe con las
--      claves públicas. Sube el navegador con una URL firmada a `pendientes/` y el servidor revisa
--      el archivo, lo guarda en `<aviso>/<nombre al azar>` y borra el pendiente. Los pendientes que
--      nadie reclamó se limpian con la tarea programada /api/v1/cv/limpiar (más de 24 h).
--
-- Escala: índices por dueño y fecha (bandeja de T63), por aviso y por fecha (retención de T65).
-- `creado_en` es el campo de retención (DA-14: 24 meses; el borrado es de T65, no está acá). Si la
-- tabla crece (D-10) se puede partir por `creado_en`: ninguna otra tabla la referencia salvo
-- `contacto_respuesta`, que se parte con ella.
--
-- No se aplica a ningún entorno desde acá: la aplica quien revisa el PR (staging, luego producción).

-- ---------------------------------------------------------------------------------------------
-- 1. Tablas
-- ---------------------------------------------------------------------------------------------
create table public.contacto (
  id             bigint generated always as identity primary key,
  aviso_id       bigint not null references public.aviso (id) on delete cascade,
  -- Dueño del aviso al momento del contacto: lo copia contacto_crear(). Sirve para la RLS y para
  -- la bandeja, sin unir con `aviso` en cada lectura.
  anunciante_id  uuid not null references public.anunciante (id) on delete cascade,
  medio          text not null check (medio in ('formulario', 'postulacion')),
  nombre         text not null check (char_length(btrim(nombre)) between 1 and 120),
  -- En minúsculas (contacto_crear() lo normaliza).
  email          text not null check (char_length(email) <= 254 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'
                                      and email = lower(email)),
  telefono       text check (telefono is null or (char_length(telefono) <= 30
                   and char_length(regexp_replace(telefono, '[^0-9]', '', 'g')) >= 8)),
  mensaje        text check (mensaje is null or char_length(mensaje) <= 2000),
  -- Huella del mensaje normalizado (la calcula el servidor): evita guardar dos veces el mismo envío.
  huella_mensaje text check (huella_mensaje is null or char_length(huella_mensaje) <= 64),
  estado         text not null default 'nuevo' check (estado in ('nuevo', 'respondido', 'archivado')),
  -- CV (solo postulaciones). Ruta dentro del bucket privado `cv`; nunca se devuelve al navegador.
  cv_ruta        text check (cv_ruta is null or cv_ruta ~ '^[0-9]+/[0-9a-f]{32}\.(pdf|doc|docx)$'),
  cv_nombre      text check (cv_nombre is null or char_length(cv_nombre) between 1 and 120),
  cv_bytes       integer check (cv_bytes is null or cv_bytes between 1 and 5242880),
  -- Retención (DA-14, T65): se cuenta desde acá.
  creado_en      timestamptz not null default now(),
  constraint contacto_cv_completo check (
    (cv_ruta is null) = (cv_nombre is null) and (cv_ruta is null) = (cv_bytes is null)),
  constraint contacto_cv_solo_postulacion check (cv_ruta is null or medio = 'postulacion'),
  constraint contacto_postulacion_con_telefono check (medio <> 'postulacion' or telefono is not null)
);
comment on table public.contacto is
  'Consulta o postulación a un aviso (PRD §8.7, §10). Se crea solo con contacto_crear(). Retención 24 meses desde creado_en (DA-14, T65).';
comment on column public.contacto.cv_ruta is 'Ruta en el bucket privado cv. Solo la lee el servidor (contacto_cv_ruta / service_role).';

-- Una persona (correo) se postula una sola vez a cada aviso (PRD §5.4.1).
create unique index contacto_postulacion_unica on public.contacto (aviso_id, email) where medio = 'postulacion';
-- Mismo envío repetido (mismo aviso, correo y mensaje): no se guarda dos veces (D-12).
create unique index contacto_consulta_repetida on public.contacto (aviso_id, email, huella_mensaje) where medio = 'formulario';
-- Bandeja del anunciante (T63): sus contactos, los más nuevos primero (paginación por cursor).
create index contacto_dueno_idx on public.contacto (anunciante_id, creado_en desc, id desc);
create index contacto_aviso_idx on public.contacto (aviso_id, creado_en desc, id desc);
-- Retención y exportación (T65).
create index contacto_creado_idx on public.contacto (creado_en);

create table public.contacto_respuesta (
  contacto_id bigint not null references public.contacto (id) on delete cascade,
  orden       smallint not null check (orden between 1 and 5),
  -- La pregunta puede cambiar o borrarse después: se guarda también su texto.
  pregunta_id bigint references public.aviso_pregunta (id) on delete set null,
  pregunta    text not null check (char_length(pregunta) between 1 and 200),
  -- Sí (true) o No (false), como pide el formulario de Publicar empleo.
  respuesta   boolean not null,
  creado_en   timestamptz not null default now(),
  primary key (contacto_id, orden)
);
comment on table public.contacto_respuesta is 'Respuestas Sí/No a las preguntas del anunciante (aviso_pregunta) al postularse.';

-- ---------------------------------------------------------------------------------------------
-- 2. RLS y permisos
-- ---------------------------------------------------------------------------------------------
alter table public.contacto enable row level security;
alter table public.contacto_respuesta enable row level security;
revoke all on public.contacto from public, anon, authenticated;
revoke all on public.contacto_respuesta from public, anon, authenticated;

-- El anunciante lee solo lo suyo y sin la ruta del CV ni la huella. No escribe nada (el estado
-- «respondido/archivado» es de T63, con su propia función).
grant select (id, aviso_id, anunciante_id, medio, nombre, email, telefono, mensaje, estado, cv_nombre, cv_bytes, creado_en)
  on public.contacto to authenticated;
create policy contacto_select_dueno on public.contacto
  for select to authenticated
  using (anunciante_id = (select auth.uid()));

grant select on public.contacto_respuesta to authenticated;
create policy contacto_respuesta_select_dueno on public.contacto_respuesta
  for select to authenticated
  using (exists (select 1 from public.contacto c
                 where c.id = contacto_id and c.anunciante_id = (select auth.uid())));

-- ---------------------------------------------------------------------------------------------
-- 3. Alta de un contacto (la única puerta)
-- ---------------------------------------------------------------------------------------------
-- Resultado (y si la confirmación salió, según el tope diario): ok | duplicado | aviso_no_activo | medio_invalido | redireccion | cv_requerido |
--            cv_no_pedido | respuestas | datos
create or replace function public.contacto_crear(
  p_aviso_id       bigint,
  p_medio          text,
  p_nombre         text,
  p_email          text,
  p_telefono       text,
  p_mensaje        text,
  p_huella_mensaje text,
  p_respuestas     jsonb,
  p_cv_ruta        text,
  p_cv_nombre      text,
  p_cv_bytes       integer,
  -- Tope diario de emails de confirmación en total (lo define el servidor, en un solo lugar). Sin
  -- tope (null o menor que 1) no se encola ninguna confirmación: falla cerrado.
  p_tope_confirmaciones     integer default null,
  p_ventana_confirmaciones  integer default 86400
)
returns table (resultado text, contacto_id bigint, confirmacion boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_aviso    public.aviso;
  v_slug     text;
  v_email    text := lower(btrim(coalesce(p_email, '')));
  v_ids      bigint[];
  v_id       bigint;
  v_elem     jsonb;
  v_vistos   bigint[] := '{}';
  v_pid      bigint;
  v_tope     integer := case when coalesce(p_tope_confirmaciones, 0) >= 1 then p_tope_confirmaciones else 0 end;
  v_ventana  integer := greatest(60, coalesce(p_ventana_confirmaciones, 86400));
  v_conf     boolean := false;
  -- Contador global del día: no lleva datos de nadie (no es una IP ni un correo).
  c_accion   constant text := 'contacto_confirmacion_dia';
  c_clave    constant text := 'contacto-confirmacion-global';
begin
  select a.* into v_aviso from public.aviso a where a.id = p_aviso_id;
  -- Activo y vigente: pausado, vencido, eliminado o borrador no reciben contactos.
  if not found or v_aviso.estado <> 'activa' or (v_aviso.vence_en is not null and v_aviso.vence_en <= now()) then
    return query select 'aviso_no_activo'::text, null::bigint, false; return;
  end if;
  select s.slug into v_slug from public.seccion s where s.id = v_aviso.seccion_id;
  -- La postulación es de Empleos; la consulta, de las demás secciones.
  if (p_medio = 'postulacion') is distinct from (v_slug = 'empleos') or p_medio not in ('formulario', 'postulacion') then
    return query select 'medio_invalido'::text, null::bigint, false; return;
  end if;
  if v_aviso.redireccion_url is not null then
    return query select 'redireccion'::text, null::bigint, false; return;
  end if;

  -- CV: solo si el aviso lo pide, y entonces es obligatorio.
  if v_aviso.pedir_cv and p_cv_ruta is null then
    return query select 'cv_requerido'::text, null::bigint, false; return;
  end if;
  if not v_aviso.pedir_cv and p_cv_ruta is not null then
    return query select 'cv_no_pedido'::text, null::bigint, false; return;
  end if;
  if p_cv_ruta is not null and p_cv_ruta not like (p_aviso_id::text || '/%') then
    return query select 'datos'::text, null::bigint, false; return;
  end if;

  -- Respuestas (solo en postulaciones): exactamente las preguntas del aviso, una vez cada una, con
  -- Sí o No. La consulta no lleva preguntas.
  select coalesce(array_agg(q.id order by q.orden), '{}') into v_ids
  from public.aviso_pregunta q where q.aviso_id = p_aviso_id and p_medio = 'postulacion';
  if p_respuestas is null or jsonb_typeof(p_respuestas) is distinct from 'array'
     or jsonb_array_length(p_respuestas) <> coalesce(cardinality(v_ids), 0) then
    return query select 'respuestas'::text, null::bigint, false; return;
  end if;
  for v_elem in select * from jsonb_array_elements(p_respuestas) loop
    if jsonb_typeof(v_elem) is distinct from 'object'
       or jsonb_typeof(v_elem -> 'respuesta') is distinct from 'boolean'
       or jsonb_typeof(v_elem -> 'pregunta_id') is distinct from 'number' then
      return query select 'respuestas'::text, null::bigint, false; return;
    end if;
    v_pid := (v_elem ->> 'pregunta_id')::bigint;
    if not (v_pid = any (v_ids)) or v_pid = any (v_vistos) then
      return query select 'respuestas'::text, null::bigint, false; return;
    end if;
    v_vistos := v_vistos || v_pid;
  end loop;

  begin
    insert into public.contacto (aviso_id, anunciante_id, medio, nombre, email, telefono, mensaje, huella_mensaje,
                                 cv_ruta, cv_nombre, cv_bytes)
    values (p_aviso_id, v_aviso.anunciante_id, p_medio, btrim(p_nombre), v_email, nullif(btrim(coalesce(p_telefono, '')), ''),
            nullif(btrim(coalesce(p_mensaje, '')), ''), p_huella_mensaje, p_cv_ruta, p_cv_nombre, p_cv_bytes)
    returning id into v_id;
  exception
    when unique_violation then
      -- Igual que un alta: la persona no puede notar que ya había contactado. Dice si la
      -- confirmación habría salido (sin consumir el tope: un repetido no gasta lugar).
      if v_tope > 0 then
        v_conf := public.intentos_restantes(c_clave, c_accion, v_tope, v_ventana) > 0;
      end if;
      return query select 'duplicado'::text, null::bigint, v_conf; return;
    when check_violation or not_null_violation then
      return query select 'datos'::text, null::bigint, false; return;
  end;

  insert into public.contacto_respuesta (contacto_id, orden, pregunta_id, pregunta, respuesta)
  select v_id, q.orden, q.id, q.texto, (e ->> 'respuesta')::boolean
  from jsonb_array_elements(coalesce(p_respuestas, '[]'::jsonb)) e
  join public.aviso_pregunta q on q.id = (e ->> 'pregunta_id')::bigint;

  -- Mensajes mínimos: solo el id. Los datos se leen al enviar (email_cola_leer).
  perform pgmq.send('emails', jsonb_build_object('tipo', 'contacto_nuevo', 'contacto_id', v_id), 0);
  -- Confirmación a quien contactó: solo si el día no llegó al tope. El contacto y el email al
  -- anunciante salen igual.
  if v_tope > 0 then
    select l.permitido into v_conf from public.consumir_limite(c_clave, c_accion, v_tope, v_ventana) l;
    v_conf := coalesce(v_conf, false);
  end if;
  if v_conf then
    perform pgmq.send('emails', jsonb_build_object('tipo', 'contacto_confirmacion', 'contacto_id', v_id), 0);
  end if;

  return query select 'ok'::text, v_id, v_conf;
end;
$$;
comment on function public.contacto_crear(bigint, text, text, text, text, text, text, jsonb, text, text, integer, integer, integer) is
  'Alta de una consulta o postulación (T61, T62). Solo service_role: el servidor valida reCAPTCHA, límites y CV antes. Devuelve si la confirmación a quien contactó salió o no (tope diario).';

-- El dueño del aviso pide la ruta del CV de un contacto suyo; quien no es el dueño recibe null.
-- La URL firmada de corta duración la genera el servidor (Storage) con esa ruta (PR 5B).
create or replace function public.contacto_cv_ruta(p_contacto_id bigint)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select c.cv_ruta
  from public.contacto c
  where c.id = p_contacto_id and c.anunciante_id = (select auth.uid())
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.contacto_crear(bigint, text, text, text, text, text, text, jsonb, text, text, integer, integer, integer)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
  revoke execute on function public.contacto_cv_ruta(bigint) from public, anon;
  grant execute on function public.contacto_cv_ruta(bigint) to authenticated, service_role;
end
$$;

-- ---------------------------------------------------------------------------------------------
-- 4. Cola de emails: tipos nuevos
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
         end
  from pgmq.read('emails', greatest(30, least(coalesce(p_segundos, 300), 3600)),
                 greatest(1, least(coalesce(p_cantidad, 50), 100))) m;
end;
$$;
revoke execute on function public.email_cola_leer(integer, integer) from public, anon, authenticated;
grant execute on function public.email_cola_leer(integer, integer) to service_role;

-- ---------------------------------------------------------------------------------------------
-- 5. Bucket privado de CV
-- ---------------------------------------------------------------------------------------------
-- Sin políticas en storage.objects para anon ni authenticated: nadie lee ni escribe con la clave
-- pública. Firma, sube, mueve y borra solo el servidor (clave de servicio). Un CV se descarga
-- únicamente con una URL firmada de corta duración que genera el servidor para el dueño del aviso.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cv', 'cv', false, 5242880, array[
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
