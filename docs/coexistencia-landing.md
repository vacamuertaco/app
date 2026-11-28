# Coexistencia con la landing

`vacamuerta.co` **sigue sirviendo la landing** hasta el lanzamiento. La landing es otro repo y otro
proyecto de Vercel (`landing`); este repo no la toca.

| Proyecto Vercel | Root dir     | Dominios                                   | Hasta el lanzamiento                  |
|-----------------|--------------|--------------------------------------------|---------------------------------------|
| `landing`       | (otro repo)  | `vacamuerta.co`                            | Sirve el sitio público                |
| `app`           | `apps/web`   | `app-*.vercel.app` (previews y producción) | Sin dominio propio; uso interno       |
| `app-admin`     | `apps/admin` | `app-admin-*.vercel.app`                   | Sin dominio propio; uso interno       |

## Lanzamiento (a ejecutar solo con aprobación explícita)

1. Quitar `vacamuerta.co` del proyecto `landing`.
2. Agregarlo al proyecto `app` y agregar `admin.vacamuerta.co` a `app-admin`.
3. Verificar DNS/certificados y que la landing (o una redirección) cubra lo que haga falta.
4. Rollback: invertir los pasos 1 y 2; la landing no se modifica en ningún momento.

La tabla `waitlist` pertenece a la landing: este repo no la recrea ni la altera.
