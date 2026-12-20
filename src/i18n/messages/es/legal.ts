import type { Messages } from "..";
import type { Translation } from "../../types";

// Privacy policy, terms, refund policy and acceptable use, in Spanish; the English version governs.
export default {
  page: {
    contents: "Contenido",
    lastUpdated: "Última actualización:",
    shortVersion: "La versión corta",
    englishGoverns:
      "Esta página es una traducción. Si difiere de la <link>versión en inglés</link>, prevalece la versión en inglés.",
  },
  disclosure:
    "Nuestro proceso de pedidos lo lleva a cabo nuestro revendedor en línea {merchant}, el comerciante registrado (merchant of record) de todos nuestros pedidos. {merchant} gestiona el pago, los recibos, el impuesto sobre las ventas o el IVA, los reembolsos y el soporte de facturación.",
  privacy: {
    meta: {
      title: "Política de privacidad: dónde se guarda tu currículum",
      description:
        "Qué recopila {brand}, dónde se guarda tu currículum y quién más lo procesa, en palabras simples. Sin anuncios, sin cookies de rastreo, sin vender tus datos.",
    },
    title: "Política de privacidad",
    intro:
      "{brand} encuentra empleos que encajan con tu currículum, te ayuda a rellenar postulaciones y a revisar y mejorar tu currículum. Esta página explica qué recopilamos, por qué y quién más lo ve.",
    summary: {
      noSelling:
        "No vendemos tus datos ni los compartimos con fines publicitarios, y no usamos anuncios ni cookies de rastreo.",
      browser:
        "Tus currículums se guardan en tu navegador. Si inicias sesión, también guardamos un respaldo para que puedas abrirlos en otros dispositivos.",
      ai: "Cada función de IA envía solo el texto que necesita, cuando la usas. Le indicamos a OpenRouter que use solo proveedores que no entrenan con él.",
      payments: "Los pagos pasan por {merchant}. Nunca vemos el número completo de tu tarjeta.",
      deleting:
        "Eliminar tu cuenta borra los datos de tu cuenta de inmediato. Si tuviste una prueba o pagaste, solo queda una huella unidireccional de tu correo, para que cada persona reciba la prueba de Pro una sola vez.",
    },
    collect: {
      title: "Qué recopilamos",
      items: {
        email:
          "<b>Tu dirección de correo electrónico,</b> si inicias sesión, ya sea con Google o con un código que te enviamos por correo. La usamos para iniciar tu sesión y para enviarte avisos importantes sobre tu cuenta o tu facturación. No hay contraseñas. Si usas Google, también comparte tu nombre y tu foto de perfil con nuestro proveedor de inicio de sesión; nosotros no los usamos.",
        resumes:
          "<b>Tus currículums.</b> Se guardan en el almacenamiento local de tu navegador, en tu dispositivo. Si inicias sesión, también guardamos una copia de respaldo en nuestra base de datos para que puedas abrirlos en otros dispositivos.",
        applications:
          "<b>Postulaciones que registras.</b> Si haces seguimiento de postulaciones, guardamos lo que ingresas (empresa, título del puesto, enlace del empleo, fecha, estado y notas) y qué currículum enviaste, para que puedas ver tu propia tasa de entrevistas. Las guías de preparación para entrevistas que creaste antes de que quitáramos esa función siguen guardadas con su postulación. Nadie más la ve.",
        letters:
          "<b>Cartas que guardas.</b> Cuando escribes una carta de presentación con la sesión iniciada, la guardamos con la empresa, el título del puesto y el enlace del empleo para el que era, y el título del currículum del que salió, para que puedas encontrarla de nuevo. Eliminar una la elimina. Nadie más las ve.",
        reminders:
          "<b>Fechas de seguimiento.</b> Cuando marcas un empleo como postulado, guardamos una fecha de seguimiento (7 días después, a menos que elijas otro número), y tu tablero la muestra en esa postulación. Otto no envía recordatorios. Guardamos la fecha con la postulación y el número de días que eliges.",
        matches:
          "<b>Correos sobre nuevos empleos compatibles.</b> Otto solo te envía correos sobre empleos compatibles si los activas con un toque en la app; hasta entonces están desactivados para todos. Para elegirlos, usa tu currículum y tu perfil laboral igual que la pestaña Empleos, y deja fuera los empleos que guardaste o a los que postulaste. Una vez activados, recibes los nuevos empleos compatibles por correo los lunes y algún consejo ocasional, como en la primera semana de enero: como máximo uno de estos cada tres días. Guardamos cuándo los activaste y desde dónde (la tarjeta del panel o tu cuenta), cuándo salió el último y cuáles te enviamos (la semana o la campaña), nunca el texto del correo. Desactívalos en los ajustes de tu cuenta o con el enlace para darte de baja con un clic que trae cada uno. Otto ya no envía los antiguos correos de consejos o de visitas. Conservamos las preferencias de correo que elegiste antes y el registro de qué consejos te enviamos y cuándo (nunca el texto del correo), pero ya no tienen ningún efecto. Los correos enviados antes siguen teniendo un enlace que funciona para darte de baja con un clic.",
        companyAlerts:
          "<b>Correos de empleos de una empresa.</b> En la página de empleos de una empresa puedes pedir un correo cuando esa empresa publique empleos nuevos, sin cuenta. Guardamos tu correo, la empresa, tu idioma, un código aleatorio para los enlaces de confirmar y darte de baja, cuándo te apuntaste, cuándo confirmaste y cuándo salió el último correo. No enviamos nada hasta que pulses Confirmar en el primer correo; las solicitudes sin confirmar se borran a los 7 días. Recibes como mucho un correo al día. El enlace para darte de baja con un clic, en cada correo, lo borra todo.",
        lastVisit:
          "<b>El último día que abriste la app.</b> Guardamos solo la fecha (nunca la hora ni la página), para contar los días entre visitas. Solo se registra donde se permiten los eventos de uso: si tu navegador envía Do Not Track o Global Privacy Control, no lo registramos.",
        workProfile:
          "<b>Tu perfil laboral.</b> Si lo completas, guardamos el país donde vives, tu zona horaria, dónde puedes trabajar sin una visa patrocinada, si quieres trabajo de tiempo completo o por contrato, y si solo quieres empleos remotos. Otto compara las ofertas de empleo con él en tu navegador, y en nuestro servidor al ordenar la pestaña Empleos. Nadie más lo ve.",
        jobs: "<b>Empleos que comparas y guardas.</b> Para ordenarte las vacantes, tu navegador envía las habilidades, los títulos de puesto y los años de experiencia que lee de tu currículum, nunca el currículum en sí ni tus datos de contacto. Los usamos solo para esa solicitud y no los guardamos ni los enviamos a una IA. Si guardas un empleo, guardamos cuál y cuándo. Los empleos vienen de las páginas públicas de empleo y de las fuentes de empleo de las empresas, cada uno enlazado a su oferta original.",
        jobsNear:
          "<b>Empleos cerca de ti y el mapa.</b> Si buscas empleos cerca de tu ubicación, tu navegador te pregunta primero y luego nos envía tu posición redondeada a cerca de 1 km para esa única búsqueda. No la guardamos: no queda con tu cuenta, ni en nuestros registros, ni en las listas guardadas del día. La ciudad que eliges para buscar cerca y tus demás filtros se recuerdan solo en tu navegador. Lo que una tarjeta de empleo dice de la empresa (cuántos empleos tiene abiertos, dónde está la mayoría, si está contratando ahora) viene de las ofertas de empleo públicas, no de ti.",
        files:
          "<b>Archivos que subes.</b> Los leemos en memoria para extraer el texto y hacer las revisiones. No guardamos los archivos.",
        usage:
          "<b>Recuentos de uso.</b> Para los usuarios con sesión iniciada, cuántas correcciones de línea, versiones adaptadas, cartas de presentación y respuestas usaste este mes (o durante tu prueba), más cualquier extra que te haya dado una invitación antes de que quitáramos las invitaciones, para que funcionen los límites del plan.",
        billing:
          "<b>Plan y estado de facturación.</b> Si te suscribes o empiezas una prueba, guardamos tu plan y los datos de la suscripción que nos envía {merchant}, como si está activa, cuándo termina tu prueba y cuándo se renueva. Nunca vemos el número completo de tu tarjeta.",
        trial:
          "<b>Registro de prueba.</b> Para que cada persona reciba la prueba de Pro una sola vez, guardamos una huella unidireccional (un hash SHA-256) del correo de cualquier persona que haya empezado una prueba o pagado. No se puede volver a convertir en tu correo, y la conservamos después de que eliminas tu cuenta, solo para comprobar si ese correo ya tuvo una prueba.",
        feedback:
          "<b>Comentarios que envías.</b> Tu nota, si es un problema o una idea, y la página desde la que la enviaste. Si iniciaste sesión, queda vinculada a tu cuenta.",
        removed:
          "<b>Funciones que quitamos.</b> Los enlaces para compartir, los portafolios, la bitácora profesional, el seguimiento con correos de empleo reenviados, las invitaciones, el estilo de escritura, los mensajes de contacto, las respuestas de postulación guardadas en la app, los resúmenes semanales, los puntos y las notas de la campana del panel ya no existen, y eliminamos lo que guardaban.",
        abuse:
          "<b>Contadores de prevención de abuso.</b> Para frenar el abuso, contamos las solicitudes por dirección IP, dispositivo y dirección de correo en ventanas de tiempo cortas. Estos contadores se eliminan después de unos dos días.",
        logs: "<b>Registros técnicos.</b> Nuestros servidores registran eventos como errores. Los registros nunca incluyen el texto de tu currículum, y las direcciones de correo que aparecen en ellos están enmascaradas.",
        events:
          "<b>Eventos de uso.</b> Qué páginas abren las personas y qué pasos dan, como subir un currículum, descargar un PDF o mejorar de plan, con recuentos simples como cuántas revisiones fallaron. Para una página, eso es el tipo de página, el nombre del sitio que te envió, las etiquetas de campaña del enlace, si estás en un celular, una tableta o una computadora, cuánto tiempo te quedaste en ella y, en algunas visitas, qué tan rápido cargó la página. Nunca incluyen el texto de tu currículum, ofertas de empleo, tu nombre ni tu dirección de correo. Si iniciaste sesión, se vinculan con el identificador aleatorio de tu cuenta. Si tu navegador envía Do Not Track o Global Privacy Control, no enviamos ninguno.",
      },
    },
    ai: {
      title: "Cómo usa Otto la IA",
      intro:
        "Otto usa modelos de IA (de forma predeterminada, GLM de Z.ai) a través de OpenRouter. Cada función envía solo el texto que necesita, y solo cuando la usas:",
      items: {
        importing:
          "<b>Importar un currículum:</b> el texto del archivo, para ordenarlo en secciones.",
        fixing:
          "<b>Corregir una línea:</b> la línea, su título de puesto y su empresa, y tus respuestas a las preguntas de Otto.",
        summary:
          "<b>Escribir tu resumen profesional:</b> tu currículum sin sus datos de contacto, o solo el resumen que le pediste a Otto que ajustara.",
        tailoring:
          "<b>Adaptación, cartas de presentación y Redactar con Otto:</b> tu currículum, la oferta de empleo y, en el caso de una respuesta, la pregunta.",
        build:
          "<b>“Crear con Otto”:</b> el empleo que quieres y lo que escribiste sobre cada empleo, nunca tu nombre.",
      },
      notes: {
        placeholders:
          "Antes de que algo de esto vaya a la IA, Otto reemplaza tu nombre, correo, número de teléfono y enlaces por marcadores, y después los vuelve a poner. Los detecta por sus patrones habituales, así que un formato poco común puede escaparse. OpenRouter pasa el texto al proveedor del modelo y devuelve el resultado. Le indicamos a OpenRouter que use solo proveedores que no entrenan con estos datos. Los proveedores pueden conservarlos por un tiempo limitado según sus propias políticas, por ejemplo para detectar abusos.",
        safety:
          "<b>Controles de seguridad:</b> el texto que escribe Otto, lo revisa un modelo de seguridad a través de OpenRouter, con la recopilación de datos desactivada, para bloquear contenido sexual o explícito.",
        noAi: "Las revisiones del reclutador, el editor y las descargas en PDF no usan IA. Las revisiones de líneas y los PDF se generan directamente en tu navegador.",
        inBrowser:
          "Una exportación de datos de LinkedIn o un archivo JSON Resume que importes se lee en tu navegador y nunca se sube. La verificación de elegibilidad de las ofertas de empleo también se hace en tu navegador, sin IA.",
        voice:
          "<b>Dictado por voz:</b> cuando presionas un botón de micrófono, tu navegador escucha solo mientras está activado. En Chrome, Edge y Safari, el servicio de voz del propio navegador (Google en Chrome, Microsoft en Edge, Apple en Safari) convierte tu voz en texto, según la política de privacidad de esa empresa. En otros navegadores, o cuando ese servicio no está disponible, el navegador graba un clip que va a nuestro proveedor de voz a texto a través de OpenRouter, con la recopilación de datos desactivada. Nunca guardamos el audio, solo el texto que conservas.",
      },
    },
    chrome: {
      title: "Extensión de Otto para el navegador",
      intro:
        "La extensión de Otto para Chrome y Edge muestra qué tan compatible es tu currículum con una oferta de empleo en la página donde la lees. Funciona así:",
      items: {
        reads:
          "<b>Qué lee:</b> el título, la empresa, la ubicación y el texto de una oferta de empleo. Solo se ejecuta en ofertas de empleo de LinkedIn, Naukri, Indeed, Greenhouse, Lever, Ashby, Workday, SmartRecruiters y Workable, y en cualquier otra página solo cuando presionas su botón en la barra de herramientas. No lee otras páginas ni tu historial de navegación, y nunca envía una postulación por ti.",
        fill: "<b>Llenar con Otto (Pro):</b> cuando lo presionas en un formulario de postulación de Greenhouse, Lever, Ashby o Workday, la extensión obtiene de tu cuenta tu nombre, correo, teléfono, ubicación, enlaces, historial laboral, educación y respuestas guardadas, los pone en ese formulario y adjunta el PDF de tu currículum; no los conserva. Nunca responde preguntas de autoidentificación ni de consentimiento y nunca envía el formulario. Redactar con Otto nos envía esa pregunta y la oferta de empleo. Después de que envías un formulario que llenó, agrega la postulación a tu tablero con el enlace, el título y la empresa del empleo.",
        device:
          "<b>La comparación se hace en tu dispositivo.</b> La extensión guarda una copia de lo que necesita la comparación en el almacenamiento del navegador para extensiones: el texto de tus currículums sin tu nombre, correo, teléfono ni enlaces, tu perfil laboral, dónde buscas trabajo y qué empleos guardaste. Actualiza esa copia cada pocas horas. Revisar una oferta no nos envía nada.",
        save: "<b>Guardar:</b> cuando presionas Guardar, la extensión nos envía el enlace, el título, la empresa, la ubicación y el texto de la oferta de ese empleo. Los guardamos con tu cuenta, para que el empleo te espere en tu tablero y Otto pueda seguir leyendo la oferta si la retiran.",
        connecting:
          "<b>Conexión:</b> la extensión guarda una clave aleatoria para tu cuenta. Nosotros guardamos solo una huella unidireccional de ella, con la fecha en que se creó y en que se usó por última vez. Deja de funcionar después de 90 días sin uso, cuando presionas Desconectar en la página de tu cuenta o en la extensión, o cuando eliminas tu cuenta.",
      },
      outro: "La extensión no muestra anuncios ni envía eventos de uso.",
    },
    payments: {
      title: "Pagos",
      checkout:
        "{disclosure} El pago se hace en el sitio de {merchant}, no en el nuestro. Allí, {merchant} recopila tus datos de pago y tu dirección de facturación (también para la prueba, para que el plan pueda empezar cuando termine) según su propia <link>política de privacidad</link>.",
      items: {
        send: "<b>Lo que le enviamos a {merchant}:</b> cuando empiezas un pago, el correo de tu cuenta, nuestro identificador aleatorio para tu cuenta y el plan que elegiste, para que el pago quede vinculado a tu cuenta. Cuando empiezas un pago o eliminas tu cuenta, también buscamos ese correo en {merchant}, para que nunca se te cobre una segunda suscripción y se cancelen todas.",
        receive:
          "<b>Lo que {merchant} nos envía:</b> el plan y el estado de tu suscripción, su período de facturación, cuándo se renueva o termina tu prueba, una cancelación pendiente, y los identificadores que {merchant} usa para ti, tu suscripción y tus pagos. Sus avisos también incluyen el nombre, el correo y la dirección de facturación del pedido, y la red y los últimos cuatro dígitos de la tarjeta. Usamos ese correo solo para vincular un pago con tu cuenta, y no guardamos ninguno de estos datos. {merchant} nunca nos envía el número completo de tu tarjeta.",
      },
    },
    cookies: {
      title: "Cookies y almacenamiento local",
      intro: "Solo usamos lo que la app necesita para funcionar:",
      items: {
        signIn:
          "<b>Las cookies de inicio de sesión</b> mantienen tu sesión iniciada. Se renuevan mientras usas la app y se eliminan cuando cierras sesión.",
        device:
          "<b>Una cookie de dispositivo</b> guarda un identificador aleatorio que limita las subidas y revisiones gratis por dispositivo. No está vinculada a tu nombre ni a tu correo, y dura un año.",
        promo:
          "<b>Una cookie de código de descuento</b> guarda un código durante {promoDays} días después de que abres un enlace que lo trae, para que se aplique al pagar. Solo guarda el código.",
        language:
          "<b>Una cookie de idioma</b> recuerda qué idioma elegiste para la app. Guarda solo esa elección y dura un año.",
        signupSource:
          "<b>Una cookie de origen del registro</b> anota la primera página que abriste y el sitio o la campaña que te trajo (solo el nombre del sitio, nunca la dirección completa). Dura 30 días, se guarda una vez con tu cuenta si te registras y no se crea si tu navegador envía Do Not Track o Global Privacy Control.",
        localStorage:
          "<b>El almacenamiento local</b> (no es una cookie) guarda en tu dispositivo tus currículums, tu progreso y qué recorridos guiados viste, hasta que los eliminas o borras los datos de tu navegador.",
        checkout:
          "<b>El pago de {merchant}</b> se hace en su propio sitio, que puede poner allí sus propias cookies para procesar el pago y prevenir fraudes, según la <link>política de privacidad</link> de {merchant}. Nuestro sitio no pone cookies de pago.",
      },
      outro:
        "No usamos anuncios ni cookies de rastreo. Para los eventos de uso de arriba, se guarda un identificador aleatorio en el almacenamiento local para que tus pasos puedan contarse juntos, entre visitas. No está vinculado a tu nombre ni a tu correo, y borrar los datos de tu navegador lo elimina.",
    },
    sharing: {
      title: "Con quién compartimos datos",
      intro:
        "No vendemos tus datos ni los compartimos con fines publicitarios. Solo usamos estos proveedores para que {brand} funcione:",
      items: {
        openRouter:
          "<b>OpenRouter</b> y el proveedor de modelos de IA al que dirige las solicitudes procesan el texto de los currículums para las funciones de IA de arriba.",
        merchant:
          "<b>{merchant}</b> procesa los pagos como nuestro comerciante registrado y revendedor en línea.",
        supabase:
          "<b>Supabase</b> aloja nuestra base de datos y gestiona el inicio de sesión, incluidas tus sesiones.",
        resend:
          "<b>Resend</b> entrega nuestros códigos de inicio de sesión y los avisos sobre tu cuenta, como el fin de una prueba.",
        google: "<b>Google</b>, solo si eliges iniciar sesión con tu cuenta de Google.",
        vercel: "<b>Vercel</b> aloja la app en sí.",
        cloudflare:
          "<b>Cloudflare</b> gestiona nuestros dominios y almacena las ofertas de empleo públicas que reúne Otto. Guardamos en él los nombres, cargos y enlaces a perfiles de fundadores de empresas (consulta «Fundadores de empresas») y ningún otro dato personal.",
        sentry:
          "<b>Sentry</b> recibe informes de errores cuando algo falla, después de quitarles los correos, los números de teléfono y el texto de los currículums.",
        posthog:
          "<b>PostHog</b> recibe los eventos de uso de arriba, para que podamos ver qué pasos ayudan y dónde se traban las personas.",
        openFreeMap:
          "<b>OpenFreeMap</b> sirve las imágenes del mapa cuando abres el mapa de Empleos, así que recibe tu dirección IP y las zonas que ves, incluida la zona a tu alrededor si usas “Ir a mi ubicación”. No le enviamos nada más.",
      },
      outro:
        "Estos proveedores pueden procesar datos fuera de tu país, incluso en Estados Unidos. También podemos compartir información si la ley lo exige.",
    },
    founders: {
      title: "Fundadores de empresas",
      intro:
        "Nuestras páginas de empresa muestran quién fundó la empresa, para que quienes se postulan sepan para quién podrían trabajar. Si fundaste una empresa con ofertas abiertas en {brand}, es posible que guardemos lo siguiente sobre ti:",
      items: {
        what: "<b>Qué guardamos:</b> tu nombre, tu cargo en la empresa y un enlace a tu perfil profesional público, si existe. También anotamos de qué página salió cada dato y cuándo la leímos. Para esto no recogemos tu correo, teléfono, foto ni domicilio.",
        where:
          "<b>De dónde viene:</b> solo de fuentes públicas: Wikidata y el sitio web de la propia empresa. Leemos un sitio solo donde permite la lectura automática. No recogemos datos de LinkedIn; solo guardamos un enlace a un perfil que Wikidata o el sitio de la empresa ya ofrecen.",
        who: "<b>Quién lo ve:</b> los miembros con sesión iniciada y un plan de pago o una prueba. Los demás solo ven cuántos fundadores tenemos registrados.",
        why: "<b>Por qué podemos usarlo:</b> por nuestro interés legítimo, y el de quienes buscan trabajo, en saber quién está detrás de una empresa que contrata. Puedes oponerte en cualquier momento.",
        long: "<b>Cuánto tiempo:</b> volvemos a revisar las empresas de vez en cuando y borramos los datos de una empresa que lleva unos 60 días sin ofertas abiertas con nosotros.",
      },
      outro:
        "Para corregir o eliminar tus datos, u oponerte, escribe a <link>{email}</link> con tu nombre y la empresa. Una vez eliminados, quedas en una lista privada que evita que volvamos a añadirte.",
    },
    retention: {
      title: "Cuánto tiempo guardamos los datos",
      items: {
        account:
          "Datos de la cuenta, respaldos de currículums, postulaciones registradas, preparación para entrevistas de antes de que la quitáramos y tu perfil laboral: hasta que los elimines o elimines tu cuenta.",
        savedJobs:
          "Empleos guardados: hasta que los quites, o 30 días después de que cierre el empleo.",
        chromeJobs:
          "Empleos guardados desde la extensión de Otto: hasta que los quites o elimines tu cuenta.",
        chromeKey:
          "La clave de la extensión de Otto: hasta que la desconectes, o 90 días después de su último uso.",
        lastVisit: "El último día que abriste la app: hasta que elimines tu cuenta.",
        codes: "Códigos de inicio de sesión: funcionan una vez y vencen después de 10 minutos.",
        feedback:
          "Comentarios: hasta que se elimine tu cuenta. Los comentarios enviados sin sesión iniciada no se vinculan a ninguna cuenta.",
        abuse: "Contadores de prevención de abuso: unos dos días.",
        uploads: "Archivos subidos: no se guardan en absoluto.",
        emailChoices:
          "Tus preferencias de correo y el registro de qué consejos te enviamos: hasta que elimines tu cuenta.",
        trialEnd:
          "Una copia de la fecha de fin de tu prueba: 30 días después de que termine la prueba, o hasta que desactives los consejos.",
        letters: "Cartas de presentación que guardas: hasta que las elimines o elimines tu cuenta.",
      },
    },
    choices: {
      title: "Tus opciones",
      items: {
        resumes:
          "Elimina cualquier currículum en el estudio cuando quieras. Su respaldo se borra de inmediato; la copia en este navegador espera en Eliminados recientemente durante 30 días, o hasta que cierres sesión o vacíes esa sección.",
        account:
          "Elimina tu cuenta desde la <link>página de tu cuenta</link>. Esto borra de inmediato tu correo, tu registro de inicio de sesión, los respaldos de currículums, las postulaciones registradas y su preparación, tu perfil laboral, cartas de presentación, respuestas guardadas, empleos guardados, la conexión de la extensión de Otto, preferencias de correo, comentarios y registros de uso, y cierra tu sesión en todos los dispositivos. Eliminar tu cuenta cancela de inmediato tu plan de pago o tu prueba, y no se te volverá a cobrar. Solo queda la huella de prueba mencionada arriba.",
        data: "Pídenos una copia de tus datos, o que los corrijamos o eliminemos, escribiendo a <link>{email}</link>. También puedes presentar una queja ante tu autoridad local de protección de datos.",
      },
    },
    children: {
      title: "Menores",
      body: "{brand} no está pensado para menores de 16 años, y no recopilamos sus datos a sabiendas.",
    },
    changes: {
      title: "Cambios en esta política",
      body: "Si cambiamos esta política, actualizaremos la fecha de arriba. Si un cambio afecta cómo usamos tus datos, avisaremos por correo a los usuarios con sesión iniciada antes de que entre en vigor.",
    },
    contact: {
      title: "Contacto",
      body: "¿Preguntas sobre privacidad? Escribe a <link>{email}</link>.",
    },
  },
  terms: {
    meta: {
      title: "Términos del servicio: planes, límites y cancelación",
      description:
        "Las reglas para usar {brand}, en palabras simples: tu contenido sigue siendo tuyo, qué incluye y cuánto cuesta cada plan, sus límites mensuales y cómo cancelar.",
    },
    title: "Términos del servicio",
    intro:
      "Estos términos son el acuerdo entre tú y {brand} cuando usas este sitio. Al usarlo, los aceptas. Los hicimos cortos y claros a propósito.",
    summary: {
      yours: "Tus currículums y todo lo que escribes o subes siguen siendo tuyos.",
      guidance:
        "Las revisiones y sugerencias de Otto son una orientación, no una garantía de entrevista ni de empleo.",
      price: "Pro cuesta {week} a la semana, {month} al mes o {threeMonths} cada 3 meses.",
      cancel:
        "Cancela cuando quieras desde la página de tu cuenta, y conservas tu plan hasta el final del período que pagaste.",
      kept: "Si termina un plan de pago, no se elimina nada de lo que creaste.",
    },
    who: {
      title: "Quiénes somos",
      body: "{brand} es el negocio que opera este sitio y vende sus planes, y la parte con la que celebras estos términos. Puedes escribirnos a <link>{email}</link>.",
    },
    service: {
      title: "El servicio",
      asIs: "{brand} encuentra empleos que encajan con tu currículum, rellena formularios de postulación para que los revises y los envíes, y te permite revisar, editar y adaptar tu currículum y descargarlo en PDF. Lo ofrecemos tal cual. Trabajamos duro para que sea preciso y esté en línea, pero no podemos prometer que siempre esté libre de errores o disponible.",
      guidance:
        "Las revisiones y sugerencias de Otto son una orientación, no una garantía. El software de selección varía entre empleadores, y ninguna herramienta puede prometerte una entrevista o un empleo. Tú decides qué va en tu currículum, así que lee cada sugerencia antes de conservarla.",
      openData:
        "Algunos empleos proceden de datos abiertos oficiales: <link>Teaching Vacancies</link> y <link>NHS Jobs</link> (contienen información del sector público con licencia <link>Open Government Licence v3.0</link>), <link>TaiwanJobs</link> del Ministerio de Trabajo de Taiwán (<link>Open Government Data License, versión 1.0</link>) y <link>SeasonalJobs.dol.gov</link> del Departamento de Trabajo de EE. UU. Estos organismos no respaldan a {brand}.",
    },
    account: {
      title: "Tu cuenta",
      body: "Inicias sesión con un código que se envía a tu correo. Mantén segura tu cuenta de correo, ya que cualquiera que pueda leerla puede iniciar sesión como tú. Debes tener al menos 16 años para usar {brand}.",
    },
    content: {
      title: "Tu contenido es tuyo",
      yours:
        "Tus currículums y todo lo que escribes o subes siguen siendo tuyos. Nos das permiso para guardarlos y procesarlos solo para darte el servicio, por ejemplo para revisar un archivo, respaldar tus currículums o enviar texto a nuestro proveedor de IA cuando le pides ayuda a Otto. Nuestra <link>política de privacidad</link> explica cómo.",
      rights: "Sube solo contenido que tengas derecho a usar.",
    },
    misuse: {
      title: "No lo uses mal",
      items: {
        limits:
          "No intentes romper, sobrecargar o eludir el servicio o sus límites, por ejemplo con scripts, bots o muchas cuentas.",
        copy: "No copies, revendas ni extraigas datos del servicio (scraping).",
        harmful: "No subas nada ilegal o dañino, ni datos privados de otra persona.",
        pretend: "No lo uses para hacerte pasar por otra persona.",
      },
      outro: "Podemos suspender o cerrar las cuentas que incumplan estas reglas.",
    },
    ai: {
      title: "Las herramientas de escritura con IA",
      intro:
        "Las herramientas de IA (correcciones de línea, adaptación, resúmenes, cartas de presentación, respuestas a preguntas de postulación y Crear con Otto) son solo para textos de búsqueda de empleo.",
      items: {
        explicit:
          "No las uses para crear contenido sexual, sexualmente explícito ni ningún otro tipo de contenido NSFW (no apto para el trabajo).",
        hateful: "No las uses para crear contenido de odio, acoso, violento, ilegal o engañoso.",
      },
      outro:
        "La IA está configurada para rechazar esas solicitudes y dejar fuera ese material. Además, controles de seguridad automáticos bloquean el contenido sexual o explícito en lo que escribe Otto. Podemos eliminar el contenido que incumpla esta regla y suspender o cerrar la cuenta que lo pidió. Nuestra <link>política de uso aceptable</link> tiene la lista completa.",
    },
    plans: {
      title: "Planes y sus límites",
      includes: {
        title: "Qué incluye cada plan",
        free: "<b>Free:</b> el lector básico para archivos subidos, la vista del reclutador, la edición a mano, {fixes} correcciones de línea (la ayuda con el resumen profesional cuenta como una) y {tailors} versiones adaptadas al mes con Otto, {resumes} más tus versiones adaptadas, los formatos Classic y Compact, las descargas en PDF, los {matches} empleos más compatibles, tu compatibilidad en ofertas de empleo con Otto para Chrome y hasta {applications} con recordatorios de seguimiento.",
        paid: "<b>Pro</b> suma todos los empleos compatibles con filtros y empleos guardados, todos los enlaces para postular y la descripción completa, Rellenar con Otto y Redactar con Otto en los formularios de postulación, más correcciones de línea y versiones adaptadas, el resto de la ayuda con IA de Otto (cartas, respuestas, Crear con Otto y lectura con IA de los archivos subidos), los demás formatos, las descargas en Word y la verificación del permiso de trabajo. {pro} y la prueba guardan hasta {proResumes} currículums y siguen hasta {proApplications} postulaciones. Las versiones adaptadas cuentan como currículums.",
        ends: "<b>Si termina un plan de pago,</b> no se elimina nada de lo que creaste. Puedes seguir abriéndolo, editándolo y descargándolo, pero no puedes agregar más allá de los límites de Free hasta que vuelvas a mejorar tu plan.",
      },
      resumes: { one: "{count} currículum", other: "{count} currículums" },
      trackedApplications: {
        one: "{count} postulación en seguimiento",
        other: "{count} postulaciones en seguimiento",
      },
      resets: {
        title: "Cuándo se reinician los límites",
        intro:
          "Cada plan tiene un límite para cada cosa que Otto hace con IA, que se muestra en la tabla de abajo.",
        items: {
          free: "<b>Free:</b> las correcciones de línea y las versiones adaptadas se reinician al inicio de cada mes calendario (UTC).",
          monthly:
            "<b>Planes semanales y mensuales:</b> los límites van de una renovación a la siguiente y se reinician cuando se renueva tu plan.",
          threeMonth:
            "<b>Planes de 3 meses:</b> los mismos límites por mes, que se reinician el día del mes en que empezó el plan. En un mes más corto se reinician su último día: un plan que empezó el día 31 se reinicia el 30 en un mes de 30 días.",
          trial: "<b>La prueba de Pro:</b> sus propios límites, más bajos, para toda la prueba.",
          unused: "Los límites no usados no se acumulan.",
          invites:
            "<b>Los extras por invitación que te queden</b>, de antes de que quitáramos las invitaciones, se suman al mes actual o a la prueba. En Free, cuentan para ese mes calendario, y los extras que no hayas usado pasan contigo cuando empiezas una prueba o mejoras tu plan ese mes.",
        },
        next: "La página de tu cuenta muestra la fecha del próximo reinicio de tus límites.",
      },
      table: {
        eachMonth: "Cada mes",
        trial: "Prueba de Pro, en total",
        none: "Ninguno",
        features: {
          tailor: "Versiones adaptadas",
          letter: "Cartas de presentación y respuestas",
          fix: "Correcciones de línea",
          import: "Lecturas con IA de un currículum subido",
          draft: "Borradores de Crear con Otto",
        },
      },
      atLimit: {
        title: "Al llegar a un límite",
        pauses:
          "Esa función se pausa hasta que se reinicien tus límites (en Free, al inicio del mes siguiente; en un plan semanal o mensual, en tu próxima renovación; en un plan de 3 meses, en el próximo día de reinicio mensual; en la prueba, hasta que empiece Pro) o, en Free, hasta que pases a Pro. Las subidas nunca se detienen: pasadas las lecturas con IA, el lector básico lee tu archivo. La edición, las revisiones del reclutador y las descargas en PDF no tienen límite en ningún plan.",
        budget:
          "Cada plan de pago también tiene un presupuesto de IA para cada período de sus límites ({proTokens} tokens en {pro}, {trialTokens} en la prueba) que cubre el uso completo de los límites de arriba y solo frena el uso automatizado o abusivo.",
        halfMillion: "medio millón",
      },
      voice: {
        title: "Dictado por voz",
        body: "El dictado por voz es gratis e ilimitado en navegadores con reconocimiento de voz integrado (Chrome, Edge y Safari). En otros navegadores, como Brave y Firefox, usa nuestro servicio de voz: hasta {freeClips} clips al día en Free y {proClips} en {pro} y en la prueba, cada uno de hasta 2 minutos.",
      },
    },
    payments: {
      title: "Pagos y cancelación",
      prices:
        "Pro cuesta {week} a la semana, {month} al mes o {threeMonths} cada 3 meses. Los precios están en dólares estadounidenses, más los impuestos que apliquen donde vivas.",
      trial:
        "Las cuentas nuevas pueden tener una prueba de Pro de {days} días por {price}, una vez por persona. Agregas una tarjeta al pagar, y el cargo de {price} (más los impuestos que apliquen) se cobra cuando empieza la prueba. Cuando termina la prueba, Pro empieza a {proMonth} al mes, a menos que canceles antes.",
      merchant:
        "{disclosure} Sus <link>términos para compradores</link> también se aplican a la compra.",
      renewal:
        "Pro se renueva al final de cada período que elegiste (1 semana, 1 mes o 3 meses) hasta que canceles. Cancela cuando quieras desde la <link>página de tu cuenta</link>, y lo conservas hasta el final del período que pagaste. Un plan no puede cambiar de duración a mitad de período: para pagar otra duración, cancela y elígela cuando termine tu período actual.",
      credit:
        "Un plan de pago {pro}, pasada cualquier prueba, puede agregar crédito prepago, de {min} a {maxUsd} cada vez, en dólares enteros, más los impuestos que apliquen. Paga la ayuda con IA solo cuando se agota la asignación del mes para esa ayuda, o el presupuesto de IA, a los precios vigentes en el momento de usarlo. El crédito es prepago y no es reembolsable una vez usado. No vence mientras exista tu cuenta, solo se puede usar mientras tengas un plan de pago y se elimina cuando se borra tu cuenta.",
      failed:
        "Si un pago falla cuando se renueva tu plan o termina tu prueba, conservas el plan unos días mientras se vuelve a intentar el pago. Si sigue fallando, tu cuenta pasa a Free hasta que actualices tu tarjeta desde la página de tu cuenta y el pago se complete.",
      changes:
        "Los precios y los límites pueden cambiar. Si cambia el precio o los límites de tu plan, te avisaremos por correo antes de que el cambio te aplique, para que puedas cancelar antes si lo prefieres.",
      refunds:
        "Las solicitudes de reembolso las gestiona {merchant} según sus <link>términos para compradores</link>. Nuestra <link>página de reembolsos</link> explica cómo pedirlo.",
    },
    ending: {
      title: "Terminar la relación",
      body: "Puedes dejar de usar {brand} y eliminar tu cuenta en cualquier momento. Podemos suspender o cerrar una cuenta que incumpla estos términos, y te diremos por qué cuando podamos. También podemos cambiar o dejar de ofrecer partes del servicio con el tiempo.",
    },
    liability: {
      title: "Límites de nuestra responsabilidad",
      body: "En la medida en que la ley lo permita, {brand} no es responsable de pérdidas indirectas, como una oportunidad de empleo perdida o ingresos perdidos. Nuestra responsabilidad total ante ti se limita a lo que nos pagaste en los 12 meses anteriores al reclamo. Nada en estos términos limita los derechos que tengas según las leyes de protección al consumidor de donde vives.",
    },
    changes: {
      title: "Cambios en estos términos",
      body: "Podemos actualizar estos términos. Cuando lo hagamos, cambiaremos la fecha de arriba, y para cambios importantes avisaremos por correo a los usuarios con sesión iniciada antes de que entren en vigor. Usar {brand} después de un cambio significa que aceptas los nuevos términos.",
    },
    contact: {
      title: "Contacto",
      body: "¿Preguntas sobre estos términos? Escribe a <link>{email}</link>.",
    },
  },
  refunds: {
    meta: {
      title: "Política de reembolsos: cancelar Pro",
      description:
        "{merchant}, nuestro comerciante registrado, gestiona los reembolsos de Pro según sus términos para compradores. Cancela cuando quieras y no se te cobrará de nuevo.",
    },
    title: "Política de reembolsos",
    intro:
      "{merchant} es nuestro comerciante registrado, y en el estado de cuenta de tu tarjeta el cargo aparece a su nombre, empezando con <b>{prefix}</b>. Así funcionan los pagos, los reembolsos y la cancelación en Pro.",
    summary: {
      cancel:
        "Cancela cuando quieras desde la página de tu cuenta. Conservas tu plan hasta el final del período que pagaste.",
      trial:
        "La prueba de Pro de {days} días cuesta {price}, que se cobra cuando empieza. Cancela antes de que termine y no pagarás nada más.",
      ask: "Para pedir un reembolso, contacta a {merchant} a través de su <link>página de ayuda para compradores</link>, o <link>escríbenos</link> desde la dirección con la que inicias sesión.",
    },
    manageBilling: "Gestionar facturación",
    pay: {
      title: "A quién le pagas",
      receipt:
        "Después de cada pago, {merchant} te envía por correo un recibo con un enlace para descargar tu factura.",
    },
    refunds: {
      title: "Reembolsos",
      body: "Las solicitudes de reembolso las gestiona {merchant} según sus <link>términos para compradores</link>. Para pedir uno, contacta a {merchant} a través de su <link>página de ayuda para compradores</link>, o escríbenos desde la dirección con la que inicias sesión y le pasaremos tu solicitud.",
    },
    cancel: {
      title: "Cancela cuando quieras",
      anytime:
        "Cancela desde la <link>página de tu cuenta</link> cuando quieras. Conservas tu plan hasta el final del período que pagaste, y luego tu cuenta pasa al plan Free. Tus currículums siguen siendo tuyos en cualquier caso.",
      trial:
        "La prueba de Pro de {days} días cuesta {price}, que se cobra cuando empieza. Cancela antes de que termine la prueba y no pagarás nada más; si no, tu primer pago de Pro se cobra cuando termine.",
    },
    deleting: {
      title: "Eliminar tu cuenta",
      body: "Eliminar tu cuenta cancela tu plan de pago de inmediato, y no se te volverá a cobrar. Termina en ese momento, no al final del período que pagaste.",
    },
    questions: {
      title: "Preguntas sobre un cargo",
      email:
        "Escribe a <link>{email}</link> desde la dirección con la que inicias sesión. Para el pago en sí, también puedes contactar a {merchant} a través de su <link>página de ayuda para compradores</link>.",
      rights:
        "Esta política no afecta los derechos que tengas según las leyes de consumo de donde vives.",
    },
  },
  acceptableUse: {
    meta: {
      title: "Política de uso aceptable de las herramientas de IA",
      description:
        "Para qué se pueden usar {brand} y sus herramientas de escritura con IA: solo textos profesionales de búsqueda de empleo. Nada explícito, de odio, ilegal ni engañoso.",
    },
    title: "Política de uso aceptable",
    intro:
      "{brand} ayuda a las personas con su búsqueda de empleo: encontrar empleos que encajan con su currículum, rellenar formularios de postulación, escribir respuestas a preguntas de postulación y cartas de presentación, y revisar, mejorar y adaptar currículums. Esta política dice para qué se puede usar y para qué no. Forma parte de nuestros <link>términos del servicio</link>.",
    purpose: {
      title: "Para qué son las herramientas de IA",
      body: "Las herramientas de escritura con IA escriben y mejoran textos de búsqueda de empleo a partir de tu propio currículum y de las ofertas de empleo que les das. Úsalas solo para eso.",
    },
    forbidden: {
      title: "No permitido",
      items: {
        sexual:
          "Contenido sexual, sexualmente explícito o sexualmente sugerente, o cualquier otro contenido NSFW (no apto para el trabajo).",
        hateful: "Contenido de odio, acoso, amenazas o violencia.",
        illegal: "Contenido ilegal, o contenido que ayude a alguien a infringir la ley.",
        deceptive:
          "Contenido engañoso: credenciales falsas, empleadores o títulos inventados, o hacerse pasar por otra persona.",
        privateData: "Datos privados de otra persona subidos sin su permiso.",
        limits:
          "Eludir las protecciones o los límites del servicio, por ejemplo con scripts, bots o muchas cuentas.",
      },
    },
    enforcement: {
      title: "Cómo la hacemos cumplir",
      body: "La IA tiene instrucciones de escribir solo textos profesionales de búsqueda de empleo y de rechazar o dejar fuera todo lo que esta política prohíbe. Además, controles de seguridad automáticos bloquean el contenido sexual o explícito en lo que escribe Otto. Podemos eliminar el contenido que incumpla esta política, y suspender o cerrar la cuenta que lo creó.",
    },
    models: {
      title: "La IA detrás",
      body: "{brand} es un producto independiente. Sus funciones de IA usan modelos de IA de terceros, a los que se accede a través de OpenRouter. No estamos afiliados a las empresas que crean esos modelos ni contamos con su respaldo. Nuestra <link>política de privacidad</link> explica qué texto se envía y cómo se protege.",
    },
    report: {
      title: "Reportar un problema",
      body: "¿Viste algo que incumple esta política? Escribe a <link>{email}</link>. Respondemos en un plazo de 3 días hábiles.",
    },
  },
} satisfies Translation<Messages["legal"]>;
