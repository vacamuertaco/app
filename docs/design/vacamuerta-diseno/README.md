# vacamuerta.co · Diseño

Export completo del prototipo de Claude Design «vacamuerta.co — Home desktop» (versión del 05/12/2026). Incluye todas las pantallas, los estilos y la documentación para implementarlo.

Lienzo original: https://claude.ai/artifact/L4fz1hzfymubYM6sB2FGGy

## Contenido
```
vacamuerta-diseno/
├── CLAUDE.md                      Instrucciones para que Claude implemente desde este diseño
├── README.md
├── pantallas/                     133 archivos .dc.html y el índice del lienzo
│   ├── *.dc.html                  Componentes de escritorio (1440), emails (600) y envoltorios de celular (Mobile*, 390)
│   └── canvas.json                Índice del lienzo: posición, tamaño y título de cada artboard
├── tokens/
│   ├── tokens.css                 Variables CSS: colores, tipografía, radios, sombras, tamaños, movimiento
│   ├── tokens.json                Los mismos tokens en JSON
│   └── estilos-compartidos.css    Unión sin duplicados de los estilos de todas las pantallas
└── docs/
    ├── INVENTARIO.md / .json      Cada pantalla con su bloque, estados y enlaces
    ├── RUTAS.md                   URL sugerida para cada pantalla
    ├── REGLAS-DE-NEGOCIO.md       Reglas que definieron el diseño (avisos, pagos, BackOffice…)
    ├── COMPONENTES.md             Botones, chips, campos, slide-over, toasts, tablas, emails
    ├── FORMATO-DC.md              Cómo leer los .dc.html
    ├── PENDIENTES.md              Decisiones abiertas
    └── vacamuerta-paleta-de-colores.pdf
```

## Bloques
0. Base: sitio público, fichas, publicación y panel.
1. Cuenta: ingresar, crear cuenta, activación, recuperar contraseña, ajustes.
2. Panel del anunciante: Mis avisos, Interesados, Pagos, resultado de Mercado Pago, Ayuda y consultas, Notificaciones, Importar avisos, Aviso publicado y páginas de error.
3. BackOffice (SuperAdmin): 13 pantallas.
4. Emails transaccionales: 10 plantillas.

## Sistema visual
- Colores de marca: `#042f34` Deep Teal, `#0b555f` Teal, `#fdc732` Amarillo, `#b3f0d9` Menta, `#e4eef0` Niebla, `#16232b` Tinta, `#41565e` Pizarra, `#d5e2e5` Línea.
- Tipografías (Google Fonts): Archivo (títulos), Public Sans (texto), IBM Plex Mono (códigos).
- Responsive con container queries; objetivos táctiles de 44 px; sin modales (slide-over o confirmación en línea).

## Para subirlo al repo
Copiá esta carpeta tal cual (por ejemplo, en `design/`) y pedile a Claude que siga `CLAUDE.md`.
