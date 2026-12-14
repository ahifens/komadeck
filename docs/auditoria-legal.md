# Auditoría legal de la web y los formularios (diciembre de 2026)

Auditoría previa a redactar las páginas legales. Todavía no se ha cambiado nada a raíz de ella. **No sustituye el asesoramiento de un abogado:** los textos finales deben revisarse antes de publicar.

## Hechos

- **No existe ninguna página legal:** ni Aviso Legal, ni Privacidad, ni Cookies, ni Condiciones. Los formularios de contacto y newsletter mencionan una política de privacidad que no existe.
- **Formularios:**

| Formulario | Datos | Casilla de privacidad | Aviso básico | Problema |
| --- | --- | --- | --- | --- |
| Contacto (portada) | nombre, email, perfil, mensaje | Sí, sin marcar y obligatoria | No | Falta el aviso básico y el enlace |
| Newsletter (blog) | email | Una sola casilla para newsletter y privacidad | No | Mezcla finalidades |
| Reservar plaza de Fundador | email, rol | No | No | Comunicación comercial sin consentimiento |
| Pedir comisión | encargo, idea, fecha | No | No | Los datos van al artista sin informar |
| Ayuda (Área de Artista) | tema, encargo, mensaje, adjunto | No | No | Falta el aviso básico |
| Mi Web (Área de Artista) | obras del artista | — | — | Licencia sobre las obras sin regular |
| Registro (versión real) | email, contraseña, rol | Por diseñar | — | Faltan condiciones y edad mínima |

- **El prototipo no envía ni guarda datos.**
- **Proveedores previstos:** Supabase (servidor en la UE, empresa de EE. UU.), Vercel, Resend, Stripe y, para la demo, Netlify.
- **Cookies:** no hay analítica, píxeles ni vídeos. El único almacenamiento es técnico (`sessionStorage` en la gestión interna). Las fuentes se cargan desde Google Fonts y envían la IP a Google.
- **Soporte:** la función de sugerencia de respuestas envía el contenido de las consultas a un proveedor externo.

## Fundamentos de Derecho

- **LSSI-CE art. 10:** identificación del prestador (Aviso Legal).
- **RGPD arts. 12–14 y LOPDGDD art. 11:** información al recoger datos, por capas.
- **RGPD arts. 6–7:** base jurídica por finalidad; consentimiento específico.
- **LSSI-CE arts. 20–21:** comunicaciones comerciales con consentimiento previo y baja en cada envío.
- **RGPD art. 28 y arts. 44–49:** contratos de encargo de tratamiento y transferencias internacionales.
- **LSSI-CE art. 22.2 y Guía de cookies de la AEPD.**
- **Marketplace:**
  - consumidores (TRLGDCU: información precontractual y desistimiento, con sus excepciones);
  - Reglamento (UE) 2019/1150 (P2B);
  - Reglamento (UE) 2022/2065 (DSA: punto de contacto, notificación y acción, motivación de retiradas, trazabilidad de comerciantes);
  - obligación de informar a Hacienda de los ingresos de los vendedores (DAC7).
- **LOPDGDD art. 7:** consentimiento de menores desde los 14 años; para contratar y cobrar se recomienda exigir 18.

## Riesgos (de mayor a menor)

1. Recogida de datos en seis formularios sin información legal, y enlace a una política inexistente.
2. Newsletter y aviso de Fundadores sin consentimiento separado (LSSI-CE art. 21).
3. Marketplace sin condiciones de uso: pagos por hitos, disputas, licencia de las obras, comisiones, retirada de webs y responsabilidades.
4. Proveedores fuera de la UE sin informar, incluida la herramienta de Soporte. Hay que informar de ella aunque se redacte de forma neutra.
5. Google Fonts cargadas desde Google sin consentimiento.
6. «Pedir comisión» cede datos al artista sin informar.

## Siguientes pasos

1. Confirmar los datos pendientes.
2. Redactar Aviso Legal, Privacidad, Cookies y Condiciones, con `[PENDIENTE DE CONFIRMAR: …]` donde falten datos.
3. Adaptar los formularios: aviso básico, casilla de privacidad sin marcar y con enlace, casilla de newsletter aparte y opcional, y aviso de cesión al artista.
4. Alojar las fuentes en la propia web. Sin analítica no hace falta banner de cookies.
5. Revisión por un abogado y firma de los contratos de encargo con los proveedores.

## Datos pendientes de confirmar

1. Titular (autónomo o sociedad): nombre o razón social, NIF/CIF, domicilio y datos registrales.
2. Email (y teléfono opcional) para privacidad.
3. Ámbito territorial.
4. Edad mínima y si hay clientes particulares.
5. Proveedores definitivos, PayPal y analítica.
6. Plazos de conservación.
7. Uso de la sugerencia de respuestas con datos reales: proveedor y términos.
8. Comisiones: 7 %, Fundador y VIP.
9. Responsabilidad en encargos y disputas.
10. Licencia sobre las obras (artista → KomaDeck y artista → cliente).
