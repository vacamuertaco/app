-- SEMILLA DE EMPLEOS PARA STAGING. NUNCA EN PRODUCCIÓN.
--
-- 14 avisos de Empleos de ejemplo (activos, tipo Simple) para probar la Home, el listado y las fichas
-- en staging. Son textos inventados: las empresas no existen y el mail de contacto es de un dominio
-- reservado (semilla.example.com), que además el público nunca ve (DA-25). Van todos a la cuenta
-- de prueba «QA Persona Prueba» de staging (no se crean usuarios ni se toca auth).
--
-- No es una migración (no está en supabase/migrations: `supabase db push` no la aplica) y la base
-- local de desarrollo y CI no la carga (config.toml: db.seed desactivado).
--
-- Pasa por las mismas reglas que la publicación: cada aviso nace borrador y se publica con un
-- `update ... set estado = 'activa'`, así el trigger de la base valida atributos, rubro, ubicación y
-- completitud, y calcula el texto plano, la provincia, la búsqueda, el código VM-nnnn y el slug.
-- Los datos (bloque JSON de abajo) los verifica `packages/validacion/src/semilla-empleos.test.ts`
-- con `validarAviso` y `sanearHtml`, igual que el servidor al publicar.
-- La única excepción: para escalonar las fechas, al final se desactiva el trigger dentro de la
-- transacción y se corrigen solo `creado_en`, `publicado_en` y `actualizado_en` de los avisos que
-- se acaban de cargar (la base siempre publica con now()).
--
-- Cómo aplicarla, solo en staging, en una misma sesión (SQL editor o psql):
--
--   set vm.entorno = 'staging';
--   \i supabase/semillas/staging_empleos.sql      -- o pegar este archivo a continuación
--
-- Sin `vm.entorno = 'staging'` en la sesión, el bloque de abajo corta con un error y no se inserta
-- nada (todo va en una transacción). Es idempotente: un aviso de la semilla que ya existe (mismo
-- título, misma cuenta y el mail de la semilla) no se vuelve a cargar.
-- La app los muestra en hasta 2 minutos en la Home y el listado, y 5 en la ficha (caché de datos),
-- o al instante con un nuevo deploy.
--
-- Para sacarlos (las preguntas y las vistas se borran en cascada):
--   set vm.entorno = 'staging';
--   delete from public.aviso
--   where anunciante_id = 'cadbf9ae-8b58-4416-80d7-95b18a534ac0' and contacto_email = 'postulaciones@semilla.example.com';

begin;

do $$
begin
  if coalesce(current_setting('vm.entorno', true), '') <> 'staging' then
    raise exception 'Semilla de Empleos solo para staging. Ejecutá antes, en la misma sesión: set vm.entorno = ''staging'';';
  end if;
  -- La cuenta de prueba de staging («QA Persona Prueba»).
  if not exists (select 1 from public.anunciante where id = 'cadbf9ae-8b58-4416-80d7-95b18a534ac0') then
    raise exception 'No está la cuenta de prueba de staging (anunciante cadbf9ae-…). No se cargó nada.';
  end if;
end
$$;

create temporary table semilla_empleos on commit drop as
select *
from jsonb_to_recordset($avisos$
[
  {
    "titulo": "Operador de boca de pozo",
    "rubro": "petroleo-y-gas",
    "localidad": "anelo",
    "dias": 0, "horas": 2,
    "empresa": "Meseta Servicios de Pozo",
    "confidencial": false,
    "moneda": "ARS", "desde": 2400000, "hasta": 2900000, "oculto": false,
    "pedir_cv": true,
    "atributos": {
      "experiencia": "semi_senior", "jornada": "completa", "regimen": "rotativo_14x14", "presencialidad": "presencial", "vacantes": 3,
      "tareas": ["Controlar parámetros de presión y caudal en boca de pozo", "Registrar novedades del turno y reportar al supervisor", "Asistir en maniobras de apertura y cierre de válvulas"],
      "requisitos": ["Dos años de experiencia en yacimiento", "Curso de seguridad en operaciones de pozo vigente", "Disponibilidad para diagrama 14x14"],
      "beneficios": ["Traslado desde Neuquén Capital", "Alojamiento y comidas en base", "Ropa de trabajo y EPP"]
    },
    "preguntas": [],
    "descripcion_html": "<p>Sumamos operadores de boca de pozo para un yacimiento no convencional a 20 km de Añelo. Vas a trabajar en cuadrilla, con supervisión en el turno y procedimientos escritos para cada maniobra.</p><h3>Cómo es el trabajo</h3><p>El diagrama es 14x14 con traslado incluido desde Neuquén Capital. Durante el turno el alojamiento y las comidas corren por cuenta de la empresa.</p>"
  },
  {
    "titulo": "Chofer de camión cisterna con licencia profesional",
    "rubro": "transporte-y-logistica",
    "localidad": "rincon-de-los-sauces",
    "dias": 0, "horas": 5,
    "empresa": "Tranquera Sur Logística",
    "confidencial": false,
    "moneda": "ARS", "desde": 2100000, "hasta": null, "oculto": false,
    "pedir_cv": false,
    "atributos": {
      "experiencia": "senior", "jornada": "completa", "regimen": "rotativo_7x7", "presencialidad": "presencial", "vacantes": 2,
      "tareas": ["Transportar agua y fluidos entre locaciones", "Hacer el control diario de la unidad antes de salir", "Completar remitos y planillas de viaje"],
      "requisitos": ["Licencia profesional con la categoría para cargas", "Curso de manejo defensivo", "Experiencia de manejo en ripio"],
      "beneficios": ["Viáticos por día de trabajo", "Unidad asignada con mantenimiento al día"]
    },
    "preguntas": ["¿Qué categoría de licencia profesional tenés y hasta cuándo está vigente?", "¿Manejaste antes en caminos de ripio de yacimiento?"],
    "descripcion_html": "<p>Buscamos choferes para camiones cisterna que circulan entre locaciones de la zona de Rincón de los Sauces. Las unidades son modelo reciente y tienen mantenimiento programado.</p><p>Trabajamos en diagrama 7x7. Valoramos experiencia en <b>caminos de ripio</b> y manejo nocturno.</p>"
  },
  {
    "titulo": "Analista contable con experiencia en servicios petroleros",
    "rubro": "administracion-y-oficina",
    "localidad": null,
    "dias": 1, "horas": 3,
    "empresa": "Confluencia Gestión Contable",
    "confidencial": false,
    "moneda": "ARS", "desde": 1900000, "hasta": 2300000, "oculto": false,
    "pedir_cv": true,
    "atributos": {
      "experiencia": "semi_senior", "jornada": "completa", "regimen": "dias_fijos", "presencialidad": "remoto",
      "tareas": ["Conciliar cuentas bancarias y de proveedores", "Preparar la información para las liquidaciones de impuestos", "Armar reportes mensuales de costos por contrato"],
      "requisitos": ["Título de contador o estudiante avanzado", "Manejo de planillas de cálculo", "Experiencia con clientes de servicios a la industria"],
      "beneficios": ["Trabajo cien por ciento remoto", "Horario de lunes a viernes"]
    },
    "preguntas": [],
    "descripcion_html": "<p>Estudio contable que atiende a empresas de servicios de la cuenca busca un analista para sumarse al equipo. El puesto es remoto, con reuniones semanales por videollamada.</p><ul><li>Lunes a viernes de 9 a 17.</li><li>Equipo de cinco personas.</li></ul>"
  },
  {
    "titulo": "Ayudante de cocina para campamento",
    "rubro": "gastronomia-y-hoteleria",
    "localidad": "anelo",
    "dias": 2, "horas": 1,
    "empresa": "Hostería La Barda",
    "confidencial": false,
    "moneda": "ARS", "desde": 1300000, "hasta": 1500000, "oculto": false,
    "pedir_cv": false,
    "atributos": {
      "experiencia": "sin_experiencia", "jornada": "completa", "regimen": "rotativo_14x14", "presencialidad": "presencial", "vacantes": 4,
      "tareas": ["Preparar ingredientes y mantener el orden de la cocina", "Servir desayunos, almuerzos y cenas", "Limpiar utensilios y superficies"],
      "requisitos": ["Libreta sanitaria vigente", "Ganas de aprender y trabajar en equipo"],
      "beneficios": ["Alojamiento en el campamento", "Capacitación en manipulación de alimentos"]
    },
    "preguntas": [],
    "descripcion_html": "<p>Buscamos ayudantes de cocina para el comedor de un campamento de trabajo cerca de Añelo, donde se sirven unas 120 comidas por turno. No hace falta experiencia: te capacitamos.</p>"
  },
  {
    "titulo": "Técnico electromecánico para mantenimiento de planta",
    "rubro": "mantenimiento-y-servicios-industriales",
    "localidad": "plaza-huincul",
    "dias": 3, "horas": 4,
    "empresa": "Calden Mantenimiento Industrial",
    "confidencial": false,
    "moneda": "ARS", "desde": 2200000, "hasta": 2700000, "oculto": false,
    "pedir_cv": true,
    "atributos": {
      "experiencia": "senior", "jornada": "completa", "regimen": "dias_fijos", "presencialidad": "presencial", "vacantes": 1,
      "tareas": ["Hacer el mantenimiento preventivo de motores y bombas", "Diagnosticar fallas en tableros eléctricos", "Registrar cada intervención en el sistema de mantenimiento"],
      "requisitos": ["Título técnico electromecánico", "Tres años de experiencia en plantas industriales", "Lectura de planos eléctricos"],
      "beneficios": ["Obra social para el grupo familiar", "Capacitaciones pagas", "Comedor en planta"]
    },
    "preguntas": [],
    "descripcion_html": "<p>Incorporamos un técnico electromecánico para el equipo de mantenimiento de una planta de tratamiento en Plaza Huincul.</p><h3>Horario</h3><p>Lunes a viernes de 7 a 16, con guardias pasivas rotativas una semana por mes.</p>"
  },
  {
    "titulo": "Vigilador para obrador",
    "rubro": "seguridad",
    "localidad": "cipolletti",
    "dias": 5, "horas": 6,
    "empresa": "Sauce Blanco Seguridad",
    "confidencial": false,
    "moneda": "ARS", "desde": null, "hasta": null, "oculto": false,
    "pedir_cv": false,
    "atributos": {
      "experiencia": "junior", "jornada": "completa", "regimen": "otro", "presencialidad": "presencial", "vacantes": 2,
      "tareas": ["Controlar ingresos y egresos de personal y vehículos", "Hacer rondas en el obrador y registrar novedades"],
      "requisitos": ["Curso de vigilador habilitante", "Secundario completo", "Disponibilidad para turnos rotativos"],
      "beneficios": ["Uniforme provisto"]
    },
    "preguntas": [],
    "descripcion_html": "<p>Se buscan vigiladores para un obrador en Cipolletti. Los turnos son de 12 horas con francos rotativos que se informan con un mes de anticipación.</p>"
  },
  {
    "titulo": "Ingeniero de perforación",
    "rubro": "petroleo-y-gas",
    "localidad": "neuquen-capital",
    "dias": 6, "horas": 2,
    "empresa": "Operadora de la cuenca",
    "confidencial": true,
    "moneda": "USD", "desde": 3800, "hasta": 4600, "oculto": false,
    "pedir_cv": true,
    "atributos": {
      "experiencia": "senior", "jornada": "completa", "regimen": "rotativo_14x14", "presencialidad": "hibrido", "vacantes": 1,
      "tareas": ["Planificar programas de perforación de pozos horizontales", "Hacer el seguimiento de la operación en tiempo real", "Coordinar con contratistas de servicios"],
      "requisitos": ["Ingeniería en petróleo o afín", "Cinco años de experiencia en perforación no convencional", "Inglés técnico"],
      "beneficios": ["Esquema híbrido entre oficina y locación", "Seguro de vida adicional", "Bono anual por objetivos"]
    },
    "preguntas": ["¿Cuántos pozos horizontales seguiste como responsable?"],
    "descripcion_html": "<p>Empresa operadora de la cuenca busca un ingeniero de perforación para su equipo de pozos no convencionales. El puesto combina días de oficina en Neuquén Capital con turnos en locación.</p><p>La búsqueda es <i>confidencial</i>: los datos de la empresa se comparten en la entrevista.</p>"
  },
  {
    "titulo": "Soldador calificado para obra de ductos",
    "rubro": "construccion-y-obra-civil",
    "localidad": "catriel",
    "dias": 9, "horas": 3,
    "empresa": "Obras Confluencia",
    "confidencial": false,
    "moneda": "ARS", "desde": 2500000, "hasta": 3100000, "oculto": false,
    "pedir_cv": false,
    "atributos": {
      "experiencia": "senior", "jornada": "completa", "regimen": "rotativo_14x14", "presencialidad": "presencial", "vacantes": 5,
      "tareas": ["Soldar cañerías de acero en obra", "Preparar biseles y controlar la alineación", "Cumplir los procedimientos de soldadura aprobados"],
      "requisitos": ["Calificación vigente en soldadura de cañerías", "Experiencia en obras de ductos"],
      "beneficios": ["Traslado y alojamiento", "Herramientas provistas"]
    },
    "preguntas": [],
    "descripcion_html": "<p>Para una obra de ductos en la zona de Catriel buscamos soldadores calificados. La obra dura unos ocho meses y se trabaja en diagrama 14x14.</p><ol><li>Prueba de soldadura en nuestro taller.</li><li>Entrevista con el jefe de obra.</li></ol>"
  },
  {
    "titulo": "Enfermero para servicio médico en yacimiento",
    "rubro": "salud",
    "localidad": "san-patricio-del-chanar",
    "dias": 12, "horas": 5,
    "empresa": "Cuenca Salud Laboral",
    "confidencial": false,
    "moneda": "ARS", "desde": 2000000, "hasta": 2400000, "oculto": true,
    "pedir_cv": true,
    "atributos": {
      "experiencia": "semi_senior", "jornada": "completa", "regimen": "rotativo_7x7", "presencialidad": "presencial", "vacantes": 2,
      "tareas": ["Atender consultas y urgencias en el servicio médico", "Hacer controles de salud preocupacionales y periódicos", "Mantener el registro de atenciones"],
      "requisitos": ["Título de enfermero con matrícula vigente", "Curso de atención prehospitalaria"],
      "beneficios": ["Traslado desde San Patricio del Chañar", "Capacitación continua"]
    },
    "preguntas": [],
    "descripcion_html": "<p>Buscamos enfermeros para el servicio médico de un yacimiento cercano a San Patricio del Chañar. El servicio funciona las 24 horas y cuenta con ambulancia propia.</p>"
  },
  {
    "titulo": "Vendedor de repuestos para maquinaria pesada",
    "rubro": "comercio-y-ventas",
    "localidad": "general-roca",
    "dias": 16, "horas": 2,
    "empresa": "Repuestos del Alto Valle",
    "confidencial": false,
    "moneda": "ARS", "desde": 1400000, "hasta": 1800000, "oculto": false,
    "pedir_cv": false,
    "atributos": {
      "experiencia": "junior", "jornada": "completa", "regimen": "dias_fijos", "presencialidad": "presencial", "vacantes": 1,
      "tareas": ["Atender clientes en mostrador y por teléfono", "Armar presupuestos y seguir los pedidos"],
      "requisitos": ["Experiencia en atención al público", "Conocimientos básicos de mecánica"],
      "beneficios": ["Comisiones por venta", "Descuentos en productos"]
    },
    "preguntas": [],
    "descripcion_html": "<p>Casa de repuestos de General Roca busca vendedor para mostrador. Atendemos a talleres y empresas de servicios de toda la región.</p>"
  },
  {
    "titulo": "Electricista matriculado para instalaciones industriales",
    "rubro": "oficios",
    "localidad": "malargue",
    "dias": 21, "horas": 4,
    "empresa": "Instalaciones Payunia",
    "confidencial": false,
    "moneda": "ARS", "desde": null, "hasta": null, "oculto": false,
    "pedir_cv": false,
    "atributos": {
      "experiencia": "semi_senior", "jornada": "completa", "regimen": "rotativo_7x7", "presencialidad": "presencial", "vacantes": 2,
      "tareas": ["Montar bandejas, cableado y tableros", "Hacer mediciones y pruebas de puesta en marcha"],
      "requisitos": ["Matrícula de electricista vigente", "Experiencia en instalaciones industriales"],
      "beneficios": ["Alojamiento en Malargüe", "Viáticos"]
    },
    "preguntas": [],
    "descripcion_html": "<p>Para obras de instalaciones eléctricas en la zona de Malargüe buscamos electricistas matriculados. Se trabaja en cuadrillas de cuatro personas con un supervisor.</p>"
  },
  {
    "titulo": "Instructor de seguridad e higiene",
    "rubro": "educacion",
    "localidad": "plottier",
    "dias": 27, "horas": 3,
    "empresa": "Instituto Ruta 22",
    "confidencial": false,
    "moneda": "ARS", "desde": 900000, "hasta": 1100000, "oculto": false,
    "pedir_cv": true,
    "atributos": {
      "experiencia": "senior", "jornada": "parcial", "regimen": "dias_fijos", "presencialidad": "hibrido", "vacantes": 1,
      "tareas": ["Dictar cursos de seguridad e higiene para personal de la industria", "Preparar materiales y evaluaciones"],
      "requisitos": ["Título de técnico o licenciado en higiene y seguridad", "Experiencia dando clases a adultos"],
      "beneficios": ["Horario flexible", "Clases en sede y por videollamada"]
    },
    "preguntas": [],
    "descripcion_html": "<p>Instituto de formación de Plottier busca instructor para cursos de seguridad e higiene orientados a la industria. Son 20 horas semanales, en sede y por videollamada.</p>"
  },
  {
    "titulo": "Maquinista de motoniveladora",
    "rubro": "construccion-y-obra-civil",
    "localidad": "san-rafael",
    "dias": 34, "horas": 6,
    "empresa": "Viales del Atuel",
    "confidencial": false,
    "moneda": "ARS", "desde": 2300000, "hasta": 2600000, "oculto": false,
    "pedir_cv": false,
    "atributos": {
      "experiencia": "senior", "jornada": "completa", "regimen": "otro", "presencialidad": "presencial", "vacantes": 1,
      "tareas": ["Operar motoniveladora en apertura y mantenimiento de caminos", "Hacer el control diario del equipo"],
      "requisitos": ["Experiencia comprobable con motoniveladora", "Licencia de conducir vigente"],
      "beneficios": ["Vianda diaria", "Transporte desde San Rafael"]
    },
    "preguntas": [],
    "descripcion_html": "<p>Empresa vial de San Rafael busca maquinista de motoniveladora para el mantenimiento de caminos de acceso a locaciones del sur de Mendoza.</p>"
  },
  {
    "titulo": "Recepcionista para hotel céntrico",
    "rubro": "gastronomia-y-hoteleria",
    "localidad": "neuquen-capital",
    "dias": 41, "horas": 2,
    "empresa": "Hotel Paso Limay",
    "confidencial": false,
    "moneda": "ARS", "desde": 1200000, "hasta": 1400000, "oculto": false,
    "pedir_cv": true,
    "atributos": {
      "experiencia": "junior", "jornada": "parcial", "regimen": "otro", "presencialidad": "presencial", "vacantes": 1,
      "tareas": ["Hacer el check-in y el check-out de los huéspedes", "Responder consultas y reservas"],
      "requisitos": ["Secundario completo", "Inglés básico"],
      "beneficios": ["Comida en el turno"]
    },
    "preguntas": [],
    "descripcion_html": "<p>Hotel del centro de Neuquén Capital busca recepcionista para el turno tarde, de 15 a 21. Muchos de nuestros huéspedes viajan por trabajo a la cuenca.</p>"
  }
]
$avisos$::jsonb) as x(
  titulo text, rubro text, localidad text, dias integer, horas integer, empresa text, confidencial boolean,
  moneda text, desde bigint, hasta bigint, oculto boolean, pedir_cv boolean, atributos jsonb, preguntas jsonb,
  descripcion_html text
);

-- Rubros y localidades tienen que existir en el catálogo de staging.
do $$
declare
  v_falta text;
begin
  select string_agg(coalesce(e.rubro, '?'), ', ') into v_falta
  from semilla_empleos e
  where not exists (
    select 1 from public.categoria c join public.seccion s on s.id = c.seccion_id
    where s.slug = 'empleos' and c.slug = e.rubro);
  if v_falta is not null then
    raise exception 'Rubros que no están en el catálogo: %', v_falta;
  end if;
  select string_agg(e.localidad, ', ') into v_falta
  from semilla_empleos e
  where e.localidad is not null and not exists (select 1 from public.localidad l where l.slug = e.localidad);
  if v_falta is not null then
    raise exception 'Localidades que no están en el catálogo: %', v_falta;
  end if;
end
$$;

-- 1. Borradores (solo los que faltan).
create temporary table semilla_empleos_nuevos (id bigint primary key, titulo text not null) on commit drop;

with nuevos as (
  insert into public.aviso (
    anunciante_id, seccion_id, categoria_id, titulo, descripcion_html, localidad_id,
    precio_moneda, precio_desde, precio_hasta, precio_oculto, nombre_anunciante, ocultar_anunciante,
    contacto_email, recibir_email, recibir_whatsapp, pedir_cv, atributos
  )
  select 'cadbf9ae-8b58-4416-80d7-95b18a534ac0', s.id, c.id, e.titulo, e.descripcion_html, l.id,
         e.moneda, e.desde, e.hasta, e.oculto, e.empresa, e.confidencial,
         'postulaciones@semilla.example.com', true, false, e.pedir_cv, e.atributos
  from semilla_empleos e
  join public.seccion s on s.slug = 'empleos'
  join public.categoria c on c.seccion_id = s.id and c.slug = e.rubro
  left join public.localidad l on l.slug = e.localidad
  where not exists (
    select 1 from public.aviso a
    where a.anunciante_id = 'cadbf9ae-8b58-4416-80d7-95b18a534ac0'
      and a.contacto_email = 'postulaciones@semilla.example.com'
      and a.titulo = e.titulo
      and a.estado <> 'eliminada')
  returning id, titulo
)
insert into semilla_empleos_nuevos (id, titulo)
select id, titulo from nuevos;

-- 2. Preguntas del anunciante (hasta 5, en orden).
insert into public.aviso_pregunta (aviso_id, orden, texto)
select n.id, p.orden, p.texto
from semilla_empleos_nuevos n
join semilla_empleos e on e.titulo = n.titulo
cross join lateral jsonb_array_elements_text(e.preguntas) with ordinality as p(texto, orden);

-- 3. Publicación por la regla de la base (borrador -> activa, actor sistema): valida y fija tipo,
--    vigencia (Simple no vence), código y slug.
update public.aviso a
set estado = 'activa'
from semilla_empleos_nuevos n
where a.id = n.id;

-- 4. Fechas escalonadas (algunos de los últimos 7 días y otros más viejos). El trigger fija
--    publicado_en = now() y no deja editar las fechas: se desactiva solo para este update, dentro
--    de la transacción (si algo falla, el rollback lo vuelve a dejar activo).
alter table public.aviso disable trigger aviso_antes_de_escribir;

update public.aviso a
set publicado_en = now() - make_interval(days => e.dias, hours => e.horas),
    creado_en = now() - make_interval(days => e.dias, hours => e.horas, mins => 25),
    actualizado_en = now() - make_interval(days => e.dias, hours => e.horas)
from semilla_empleos_nuevos n
join semilla_empleos e on e.titulo = n.titulo
where a.id = n.id;

alter table public.aviso enable trigger aviso_antes_de_escribir;

select a.codigo, a.slug, a.publicado_en::date as publicado
from public.aviso a
join semilla_empleos_nuevos n on n.id = a.id
order by a.publicado_en desc;

commit;
