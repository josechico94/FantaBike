# TriCrown · The Grand Tour Game

Fanta-ciclismo para la liga: cada director deportivo elige un corredor por etapa (nunca el mismo dos veces) y la app calcula la general (tiempo − bonificaciones + penalizaciones), el maillot verde y el de lunares.

- **La Vuelta 2026**: resultados reales del Excel de la liga (hasta la etapa 19).
- **Tour de France 2027**: recorrido oficial, listo para elegir.
- Registro con email y contraseña, interfaz en italiano y español, tema claro y oscuro.

## Puesta en marcha (una sola vez, unos 10 minutos)

### 1. Supabase
1. Crea una cuenta en [supabase.com](https://supabase.com) y un proyecto nuevo (plan gratis).
2. Abre **SQL Editor → New query**, pega el contenido de [`supabase/schema.sql`](supabase/schema.sql) y toca **Run**.
3. Abre otra **New query**, pega [`supabase/02_leagues.sql`](supabase/02_leagues.sql) (ligas privadas) y toca **Run**. Después haz lo mismo con [`supabase/03_riders.sql`](supabase/03_riders.sql) (lista de corredores).
4. En **Project Settings → API** copia la **Project URL** y la **anon public key** y pégalas en [`config.js`](config.js).
5. En **Authentication → URL Configuration** pon como **Site URL** `https://josechico94.github.io/FantaBike/` y agrégala también en **Redirect URLs**.

### Acceso con Google (opcional)
1. En [Google Cloud Console](https://console.cloud.google.com/) crea un proyecto → **APIs y servicios → Pantalla de consentimiento de OAuth** (tipo *Externo*, nombre FantaBike, tu email).
2. **Credenciales → Crear credenciales → ID de cliente de OAuth → Aplicación web**.
   - **Orígenes de JavaScript autorizados**: `https://josechico94.github.io`
   - **URI de redireccionamiento autorizados**: `https://hfvgjgujtifatrroxwnj.supabase.co/auth/v1/callback`
3. Copia el **ID de cliente** y el **Secreto del cliente**.
4. En Supabase: **Authentication → Sign In / Providers → Google** → activar, pegar ID y secreto → **Save**.

### 2. GitHub Pages
En el repo: **Settings → Pages → Build and deployment → Deploy from a branch**, rama `main`, carpeta `/ (root)` → **Save**. En un par de minutos el sitio queda en `https://josechico94.github.io/FantaBike/`.

### 3. Hazte organizador
Regístrate en el sitio, confirma el email y después ejecuta en el SQL Editor de Supabase (con tu email):

```sql
update public.profiles set is_admin = true
  where id = (select id from auth.users where email = 'jose.chico@wospee.com');
```

Como organizador ves todas las elecciones y cargas los resultados de cada etapa desde la pestaña **Etapas**.

## Lista de corredores

- Al elegir, se abre un panel con buscador y los corredores agrupados por equipo; los que ya usaste aparecen tachados.
- El organizador carga la lista de inscritos desde **Cuenta → Lista de corredores** (una línea por corredor: `Nombre; Equipo; Dorsal`). Cuando la lista existe, solo se pueden elegir corredores de esa lista (lo controla la base de datos).
- Sin lista oficial, el panel muestra los corredores conocidos y permite escribir un nombre.

## Ligas

- Cualquier usuario registrado crea su liga (nombre + carrera) y su equipo (nombre + camiseta).
- **Invitar amigos**: comparte el link `…/FantaBike/?join=CÓDIGO`; quien lo abre se registra, elige nombre y camiseta y entra.
- Cada liga tiene sus propias elecciones: el mismo jugador puede estar en varias ligas con estrategias distintas.
- El creador puede renombrar la liga, cambiar la carrera (solo antes de la primera elección), expulsar participantes o eliminar la liga.
- La **liga histórica** (Excel de la Vuelta 2026) queda de solo lectura.

## Cómo funciona la seguridad

Las reglas están en la base de datos (RLS), no solo en la app:

- Solo usuarios registrados ven el sitio y los datos.
- Solo los miembros de una liga ven su información; para entrar hace falta el código de invitación.
- Cada uno escribe solo sus propias elecciones y solo antes del cierre (12:00 del día de la etapa).
- Las elecciones de los demás se ven recién después del cierre.
- El mismo corredor no se puede repetir en la misma carrera.
- Solo el organizador carga resultados.

## Estructura

```
index.html            la app (generada desde src/)
config.js             URL y clave pública de Supabase
data/vuelta2026.json  elecciones y resultados extraídos del Excel
supabase/schema.sql   tablas, reglas de seguridad y cierres de cada etapa
src/                  código fuente
  part_head.html      estilos y estructura
  part_data.js        etapas, equipos, textos IT/ES
  part_state.js       estado y formatos
  part_compute.js     cálculo de clasificaciones
  part_ill.js         ilustraciones SVG (maillots, escenas, altimetría)
  part_views.js       pantallas
  part_supa.js        registro, acceso y datos en Supabase
  part_shell.js       navegación
  part_db.js          reglas de juego compartidas (repetidos, cierres, resultados)
  build.py            regenera index.html
```

Para regenerar `index.html` después de un cambio: `cd src && python3 build.py`
