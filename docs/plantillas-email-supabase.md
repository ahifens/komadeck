# Plantillas de email de las cuentas (Supabase)

Se pegan en Supabase: **Authentication → Emails → Templates**. Cada plantilla tiene un campo **Subject** (asunto) y un campo **Body** (HTML). Hay que guardar cada una.

- Las variables entre `{{ }}` las rellena Supabase. No las cambies.
- Para que lleguen a cualquier dirección y no vayan a spam, hace falta el SMTP propio (Resend con `hola@komadeck.art`).

---

## 1. Confirm sign up (confirmar cuenta)

**Subject**

```
Confirma tu cuenta en KomaDeck
```

**Body**

```html
<div style="background:#f8f9fa;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;color:#140e2e">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:20px;padding:32px;border:1px solid #efeffa">
    <p style="margin:0 0 24px"><img src="https://komadeck.art/img/logo-email.png" width="144" height="40" alt="KomaDeck" style="display:block;border:0;width:144px;height:40px"></p>
    <h1 style="margin:0 0 12px;font-size:24px;line-height:1.2">Confirma tu email</h1>
    <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#4a4760">Gracias por crear tu cuenta. Pulsa el botón para confirmar que este email es tuyo y empezar a usar la app.</p>
    <p style="margin:0 0 28px"><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#ff2e93;color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;padding:14px 28px;border-radius:999px">Confirmar mi cuenta</a></p>
    <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#6f6c80">Si el botón no funciona, copia este enlace en el navegador:<br><a href="{{ .ConfirmationURL }}" style="color:#d6006e;word-break:break-all">{{ .ConfirmationURL }}</a></p>
    <p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#6f6c80">Si no has creado una cuenta en KomaDeck, ignora este email.</p>
  </div>
  <p style="max-width:520px;margin:16px auto 0;font-size:12px;color:#9d9ca3;text-align:center">KomaDeck · <a href="https://komadeck.art" style="color:#9d9ca3">komadeck.art</a> · hola@komadeck.art</p>
</div>
```

---

## 2. Reset password (nueva contraseña)

**Subject**

```
Elige una contraseña nueva para KomaDeck
```

**Body**

```html
<div style="background:#f8f9fa;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;color:#140e2e">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:20px;padding:32px;border:1px solid #efeffa">
    <p style="margin:0 0 24px"><img src="https://komadeck.art/img/logo-email.png" width="144" height="40" alt="KomaDeck" style="display:block;border:0;width:144px;height:40px"></p>
    <h1 style="margin:0 0 12px;font-size:24px;line-height:1.2">¿Has olvidado tu contraseña?</h1>
    <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#4a4760">Pulsa el botón para elegir una contraseña nueva. El enlace caduca pronto y solo sirve una vez.</p>
    <p style="margin:0 0 28px"><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#ff2e93;color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;padding:14px 28px;border-radius:999px">Elegir contraseña nueva</a></p>
    <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#6f6c80">Si el botón no funciona, copia este enlace en el navegador:<br><a href="{{ .ConfirmationURL }}" style="color:#d6006e;word-break:break-all">{{ .ConfirmationURL }}</a></p>
    <p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#6f6c80">Si no lo has pedido tú, ignora este email: tu contraseña sigue siendo la misma.</p>
  </div>
  <p style="max-width:520px;margin:16px auto 0;font-size:12px;color:#9d9ca3;text-align:center">KomaDeck · <a href="https://komadeck.art" style="color:#9d9ca3">komadeck.art</a> · hola@komadeck.art</p>
</div>
```

---

## 3. Change email address (cambio de email)

**Subject**

```
Confirma tu nuevo email en KomaDeck
```

**Body**

```html
<div style="background:#f8f9fa;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;color:#140e2e">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:20px;padding:32px;border:1px solid #efeffa">
    <p style="margin:0 0 24px"><img src="https://komadeck.art/img/logo-email.png" width="144" height="40" alt="KomaDeck" style="display:block;border:0;width:144px;height:40px"></p>
    <h1 style="margin:0 0 12px;font-size:24px;line-height:1.2">Confirma tu nuevo email</h1>
    <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#4a4760">Has pedido cambiar el email de tu cuenta de <b>{{ .Email }}</b> a <b>{{ .NewEmail }}</b>. Pulsa el botón para confirmarlo.</p>
    <p style="margin:0 0 28px"><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#ff2e93;color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;padding:14px 28px;border-radius:999px">Confirmar el cambio</a></p>
    <p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#6f6c80">Si no lo has pedido tú, escríbenos a soporte@komadeck.art.</p>
  </div>
</div>
```

---

## 4. Magic link

La web no usa enlaces mágicos. Puedes dejar la plantilla como está o copiar la de «Confirm sign up» cambiando el asunto por `Tu enlace para entrar en KomaDeck` y el botón por `Entrar en KomaDeck`.
