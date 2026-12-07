# Publicar en Netlify y guardar los registros en Supabase

Tiempo aproximado: 15 minutos. Todo es gratis.

## 1. Crear el proyecto en Supabase
1. Entre a https://supabase.com y cree una cuenta → **New project** (ponga nombre y una contraseña de base de datos; guárdela).
2. Espere a que termine de crearse.

## 2. Crear las tablas
1. En el menú izquierdo: **SQL Editor** → **New query**.
2. Abra el archivo `supabase/schema.sql`, y **cambie `CORREO_ADMIN@ejemplo.com` por su correo real** (aparece 6 veces; use buscar y reemplazar).
3. Pegue todo y pulse **Run**. Debe decir "Success".

## 3. Crear el usuario administrador
1. Menú **Authentication → Users → Add user → Create new user**.
2. Use **el mismo correo** que puso en el SQL y una contraseña fuerte. Marque "Auto Confirm User".
3. **Importante:** en **Authentication → Sign In / Providers** (o "Settings"), desactive **"Allow new users to sign up"**, para que nadie más pueda crear usuarios.

## 4. Conectar la página
1. En Supabase: **Project Settings → API**. Copie:
   - **Project URL** (empieza con https://…supabase.co)
   - **anon public** key.
2. Abra `public/config.js` y péguelos:
   ```js
   window.OL_CONFIG = {
     supabaseUrl: "https://SUPROYECTO.supabase.co",
     supabaseKey: "SU_ANON_KEY"
   };
   ```
   (La clave *anon* es pública por diseño. **Nunca** pegue la clave `service_role`.)

## 5. Publicar en Netlify
1. Entre a https://app.netlify.com → **Add new site → Deploy manually** y arrastre la carpeta del proyecto (el archivo `netlify.toml` ya indica que se publica `public`). Si prefiere, arrastre solo la carpeta `public`.
2. Netlify le da un link. Pruebe: abra la página, suscríbase y mire en Supabase → **Table Editor → leads**.
3. El panel está en `su-link/admin`: entre con el correo y la contraseña del paso 3.

## Para la feria
- QR de visitantes: `su-link/feria` · Modo tablet: `su-link/feria?modo=stand`.
- En `/admin` → pestaña "Códigos QR" escriba su link público para generarlos.
- **Haga una suscripción de prueba antes de la feria** y bórrela desde Supabase (Table Editor).
- Excel: botón "Descargar Excel (CSV)" en `/admin`, o en Supabase → Table Editor → Export to CSV.

## Seguridad (qué pasa si alguien curiosea)
- Cualquier persona puede *agregar* un registro (así funciona un formulario público), pero **no puede leer ni cambiar** los de los demás.
- Solo el usuario administrador (su correo) ve la lista.
- Si quiere frenar registros falsos masivos, en el futuro se puede agregar un captcha.
