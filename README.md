# app · vacamuerta.co

Marketplace regional de Vaca Muerta: Empleos, Inmuebles, Vehículos y Servicios.
Monorepo pnpm + Turborepo, TypeScript estricto. **Fase 1: arquitectura y base.**

## Instalar, compilar y levantar (un solo comando)

```bash
corepack enable && pnpm arrancar
```

Requiere Node 22 (`.nvmrc`). Levanta `apps/web` en http://localhost:3000 y `apps/admin` en
http://localhost:3001. Sin credenciales de Supabase arranca en "modo sin base"; para usar staging
completá `apps/<app>/.env.local` (ver [docs/entornos.md](docs/entornos.md)).

| Comando            | Qué hace                                      |
|--------------------|-----------------------------------------------|
| `pnpm verificar`   | lint + tipos + pruebas + build (lo mismo que CI) |
| `pnpm lint`        | ESLint en todos los paquetes                  |
| `pnpm typecheck`   | TypeScript estricto                           |
| `pnpm test`        | Vitest (reglas, validación)                   |

## Documentación

- [Arquitectura](docs/arquitectura.md)
- [Entornos, variables y migraciones](docs/entornos.md)
- [Coexistencia con la landing](docs/coexistencia-landing.md)
