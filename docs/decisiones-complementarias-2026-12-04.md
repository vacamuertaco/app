# Decisiones del fundador del 03 y 04/12/2026

Estas decisiones **reemplazan** a lo que digan el PRD (`prd-vacamuerta-co.md`), el Product Brief y las decisiones anteriores donde haya contradicción. Orden de precedencia: ver `README.md`.

> Numeración propia **F-xx** (fundador, dic 2026) para no chocar con D-xx de `decisiones-arquitectura.md`.

## 1. Publicación y moderación

- **F-01. Los avisos se publican al instante.** No hay revisión ni aprobación previa. Desaparece el estado `pendiente` (de revisión) del flujo del anunciante.
- **F-02. Moderación posterior, mínima.** Si un aviso es ofensivo, el SuperAdmin lo **pausa** o lo **elimina** desde el panel. No hay cola de moderación previa.
- **F-03. Automatización máxima.** Hoy son 2 personas en el proyecto: nadie puede estar atento a quién publica, ni aprobar o suspender avisos a mano. Todo el módulo se diseña para funcionar solo: publicación, pago, destaque, vencimiento, avisos por email y renovación. Cualquier tarea manual recurrente es un defecto de diseño y se debe señalar.

## 2. Tipos de aviso, plazos y pagos

- **F-04. Los avisos nacen Simple.** Se convierten en Destacado o Premium cuando el anunciante lo elige al publicar (o después, desde Mis avisos).
- **F-05. El Simple no vence por ahora.** Se deja una **variable de configuración** (`simple_duracion_dias`, administrable desde Configuración del BackOffice). Valor vacío o nulo = sin vencimiento. Si en el futuro se quiere que venza (por ejemplo a 180 días, 6 meses), se cambia el valor sin tocar código. Esto **reemplaza** el "Simple, 15 días" de las decisiones anteriores. Los precios no cambian.
- **F-06. Destacado ($ 18.000) y Premium ($ 45.000) duran 30 días desde la publicación con el destaque activo** (pago único, sin suscripción). Los precios siguen vigentes.
- **F-07. Mercado Pago por API es el medio de pago principal.** Cuando el pago queda aprobado, el aviso o el destaque queda publicado automáticamente (webhook de Mercado Pago, sin intervención de nadie). Sin acreditación manual para este medio.
- **F-08. Variable de configuración de duración del destaque** (`destacado_duracion_dias`, `premium_duracion_dias`), en la misma tabla de configuración que F-05.

- **F-14 (confirmada 04/12/2026). Vencimiento del destaque.** Al vencer un destaque pago (Destacado o Premium), el aviso **vuelve a Simple y sigue publicado**; no pasa a "Vencido". El stock de avisos no baja. Se avisa por email 3 días antes con botón "Renovar destaque" (nuevo pago por Mercado Pago). El aviso conserva su código e historial.
- **F-15 (confirmada 04/12/2026). Medios de pago: solo los de Mercado Pago, al principio.** Dinero en cuenta de Mercado Pago, tarjeta de débito y tarjeta de crédito. **No hay transferencia bancaria**: se eliminan del diseño el alias/CBU, la referencia VM-xxxx, la carga de comprobante y la acreditación manual. Se recomienda **Checkout Pro** (el pago se completa en Mercado Pago, sin que los datos de tarjeta pasen por nuestros servidores) y confirmación **solo por webhook firmado**, nunca por la vuelta del navegador. El webhook debe ser idempotente.
- **Estados de pago:** `pendiente`, `aprobado`, `rechazado`, `reembolsado`. Un pago aprobado publica el aviso y activa el destaque; un reembolso lo vuelve a Simple.
- **Facturas:** siguen siendo manuales al principio.

## 3. Pie del aviso: código y "Denunciar"

- **F-09.** Toda ficha de aviso muestra en el pie: `Publicación #{código}` y un enlace **Denunciar**. (Referencia: el pie de las publicaciones de Mercado Libre.)
- **F-10.** «Denunciar» **abre un slide-over** con el formulario de reporte (motivo, descripción y email opcional). No lleva a otra página. Reemplaza al flujo de la pantalla `ReportarAviso` como página completa; la pantalla se reutiliza como contenido del slide-over.
- **F-11. Reportes automatizados.** Los reportes llegan a una bandeja del BackOffice. Se evalúa una regla automática (por ejemplo, pausar un aviso al superar N reportes distintos) para no depender de revisión manual; el umbral lo define el fundador y vive en Configuración.

## 4. Regla de interfaz: no se usan modales

- **F-12. En todo el producto no hay modales.** Los paneles de detalle, formularios rápidos, confirmaciones y reportes se resuelven con **slide-over** (panel lateral) o con confirmación en línea. Aplica al sitio, al panel del anunciante y al BackOffice. Por ejemplo: «Denunciar», eliminar aviso, eliminar cuenta, detalle de aviso y detalle de contacto.

## 5. Publicidad

- **F-13.** Los espacios publicitarios (300×250) se incluyen solo si no cuestan mucho: un componente apagado por defecto, activable desde Configuración, sin red publicitaria, que no deja hueco cuando está apagado.

## 6. Consecuencias sobre lo ya diseñado

- Textos a corregir en las pantallas: «Lo revisamos en las próximas horas», «Se publica cuando lo aprobamos», «los 30 días cuentan desde ese momento», el estado «Pendiente de revisión».
- Quitar de Publicar tipo y de Revisar y publicar todo lo de transferencia y comprobante; el pago pasa a un botón "Pagar con Mercado Pago".
- Quitar el cartel de duración "15 días" del Simple en Publicar y Publicar tipo.
- Modales: reemplazar por slide-over cualquier diálogo del diseño.
- Estados de aviso del anunciante: `borrador`, `activa`, `pausada`, `vencida` (solo avisos con vencimiento), `eliminada`. Estado de pago: `pendiente`, `aprobado`, `rechazado`, `reembolsado`.
- BackOffice: sin cola de aprobación; con bandeja de Reportes y acciones Pausar y Eliminar.
