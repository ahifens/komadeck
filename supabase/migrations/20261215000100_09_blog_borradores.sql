insert into blog_posts(slug,title,category,excerpt,body,published,newsletter,author) values
('ayuda-artistas','Ahora puedes escribirnos desde tu Área de Artista','Novedades','Nueva sección Ayuda: cuéntanos qué pasa, elige el encargo y sigue el estado de tu consulta.','Hemos añadido la sección Ayuda a tu Área de Artista. Eliges el tema, nos cuentas qué pasa y, si tiene que ver con un encargo, lo seleccionas para que lo revisemos con todos los datos.

Puedes adjuntar una captura o un PDF. Cada consulta tiene su número y en Mis consultas ves si está abierta, en curso o resuelta.

Si todavía no tienes cuenta, también puedes escribirnos desde el formulario de contacto de la página principal.',false,true,null),
('qr-web','Tu web ya tiene código QR','Novedades','Descárgalo en PNG o SVG y ponlo en tus tarjetas, carteles o en el puesto de la feria.','Cada web de artista publicada en KomaDeck tiene ahora su propio código QR. Lo encuentras en tu Área de Artista, en Mi Web, justo debajo del botón para ver tu web.

Puedes descargarlo en PNG, para redes y documentos, o en SVG, que no pierde calidad aunque lo imprimas en grande: una lona, un cartel o el cartelito de precios del puesto.

El QR siempre lleva a tu web en KomaDeck y no se puede cambiar. Así nadie puede usarlo para mandar a tus clientes a otro sitio.',false,true,null),
('pago-por-hitos','Cómo funciona el pago por hitos','Guías','El dinero se queda en un depósito seguro hasta que el cliente aprueba cada entrega.','Cada encargo en KomaDeck se divide en hitos: por ejemplo, boceto, línea y color final. El cliente paga cada hito al depósito seguro antes de que empieces a trabajar en él.

Cuando entregas, el cliente revisa y aprueba. En ese momento el pago del hito se libera y llega a tu cuenta. Si no está de acuerdo, puede pedir cambios dentro de lo acordado o abrir una disputa, y el equipo revisa el caso con el dinero todavía retenido.

Las entregas intermedias llevan marca de agua. El archivo original llega al cliente cuando aprueba el último hito.',false,true,null),
('artistas-fundadores','Abrimos plazas de Artistas Fundadores','Comunidad','0 % de comisión durante 6 meses y después 3 % para siempre, para quienes entren primero.','Queremos que las primeras personas que confían en KomaDeck lo noten. Por eso abrimos plazas de Artistas Fundadores: 0 % de comisión durante 6 meses desde tu alta y, después, 3 % para siempre.

Las plazas son limitadas. Puedes reservar la tuya desde la página principal con tu email.',false,true,null) on conflict (slug) do nothing;
