# Reglas de producto que reflejan las pantallas

Estas reglas definieron el diseño. Si el código las contradice, manda este documento (y cualquier cambio posterior que decida el equipo).

## Generales
- Idioma: español rioplatense con voseo («Publicá», «Elegí», «Escribinos»). Sin lorem ipsum.
- **No hay modales en todo el producto.** Detalles, formularios rápidos, reportes y confirmaciones van en **slide-over** (panel que entra desde la derecha, 480 px; en celular ocupa todo el ancho) o en **confirmación en línea** junto a la acción.
- **Máxima automatización:** el equipo son 2 personas. Nada de tareas manuales recurrentes. Todo lo que pueda pasar solo, pasa solo y se avisa por email.
- Accesibilidad AA: foco visible, objetivos táctiles de 44 px como mínimo, campos obligatorios marcados con `*` y texto «(obligatorio)» para lectores de pantalla, errores asociados con `aria-describedby`.
- Cada pantalla contempla los estados: vacío, cargando, con datos, error de validación, error de servidor y éxito (cuando aplican).
- La franja amarilla «Datos de ejemplo» es solo del prototipo: **no va en producción**.
- Datos de contacto de ejemplo: solo placeholders (`@email-ejemplo.com`, `+54 9 299 000-0000`).

## Cuentas
- Tipos de cuenta: **Particular** o **Empresa**. Único ingreso social: **Google**.
- Contraseña: mínimo 8 caracteres con al menos un número.
- Activación: el link vence en 24 h; reenvío cada 60 s; la cuenta sin activar se borra sola a los 7 días.
- Recuperar contraseña: el link vence en 1 hora y sirve una sola vez.
- Remitente de todos los emails: `no-responder@vacamuerta.co`.

## Avisos
- Se publican **al instante, sin revisión previa**. No existe «Pendiente de revisión».
- Estados del aviso: **Borrador, Activa, Pausada, Eliminada**. (No existe «Vencido».)
- Nacen **Simple (gratis)** y el Simple **no vence**.
- Se pasa a **Destacado ($ 18.000)** o **Premium ($ 45.000)** al publicar o después desde Mis avisos. Ambos duran **30 días** desde que se aprueba el pago. Pago único. Los precios no cambian.
- Al vencer un destaque, el aviso **vuelve a Simple y sigue publicado**. Se avisa por email 3 días antes con el botón «Renovar destaque».
- Orden en resultados: Premium, después Destacado, después Simple.
- Todo aviso muestra en el pie de su ficha «Publicación #código» y el enlace **«Denunciar»**, que abre un slide-over: motivo, descripción (mín. 10 caracteres), email opcional y confirmación con número **R-xxxx**.
- Pausa automática: al juntar **3 reportes abiertos** (configurable en el BackOffice) el aviso se pausa solo y el anunciante recibe un email.

## Pagos
- Único medio: **Mercado Pago** (dinero en cuenta, débito y crédito), botón «Pagar con Mercado Pago».
- **No hay** transferencia, alias, CBU, referencia ni carga de comprobante.
- Al aprobarse el pago, el aviso queda publicado con el destaque de forma automática.
- **Mientras el pago está Pendiente, el aviso queda como Borrador** (decisión confirmada).
- Estados de pago: **Pendiente, Aprobado, Rechazado, Reembolsado**.
- La factura se envía por email y queda en Pagos.

## Publicidad
- Espacios de 300×250 solo en listados y fichas, como bloque opcional que **no deja hueco** cuando está apagado. Se prende y apaga desde Configuración del BackOffice.

## BackOffice
- Un solo rol: SuperAdmin. Sin cola de aprobación.
- Pausar, Reactivar y Eliminar con confirmación en línea.
- Pagos: solo lectura, salvo «Reembolsar».
- Configuración: duración del Simple (vacío = sin vencimiento), del Destacado y del Premium, reportes para pausar automáticamente e interruptor de publicidad.
- Bandejas con numeración: reportes **R-xxxx**, consultas **C-xxxxx**.
- Editor de notas: texto alternativo obligatorio si hay imagen, fuente obligatoria para publicar, Borrador o Publicada, Destacada con orden (1 a 5).
- **Para confirmar:** el ingreso pide un código de 6 dígitos de una app de autenticación, y el BackOffice no muestra los datos personales del interesado en Contactos. Ambas cosas las propuso el diseño y no estaban en el brief.

## Fase posterior
- Importar avisos por CSV (pantalla diseñada con la etiqueta «Fase posterior»).
- Certificación de empresas.
- Opiniones de clientes.
