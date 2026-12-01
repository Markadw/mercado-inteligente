# Mercado Inteligente

Aplicación Next.js para consultar precios y administrar ofertas de comercios.

## Despliegue

Importa el repositorio como proyecto Next.js en Vercel. La compilación usa
`npm run build` y el archivo de dependencias bloqueadas.

Configura estas variables en el entorno de Vercel:

- `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: proyecto Supabase y clave publicable.
- `CATALOGO_MODO=publico` y `CATALOGO_COMERCIOS`: UUID autorizados para el catálogo, separados por comas.
- `OFERTAS_VIGENCIA_HORAS`: opcional. Define el plazo aprobado por el equipo.
- `SUPABASE_SECRET_KEY`: opcional y solo en servidor. Habilita la creación de cuentas desde Administración.

El proyecto Supabase debe tener previamente instaladas las tablas y funciones
de operación. Mantén las credenciales en las variables del entorno.
