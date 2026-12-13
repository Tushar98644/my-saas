import { PLANS } from "@/config/plans";
import { SEO_PATHS, blogPath, examplePath } from "../../../paths";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";

const article: BlogArticle = {
  slug: "xyz-resume-formula",
  title: "Fórmula XYZ para el currículum: 30 ejemplos por empleo",
  crumb: "Fórmula XYZ del currículum",
  description:
    "La fórmula XYZ de Google para el currículum, “logré X, medido por Y, haciendo Z”, con plantilla para rellenar y 30 ejemplos de comercio, enfermería y más.",
  topic: "Currículum",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "La fórmula XYZ convierte una función en un resultado: “Logré [X], medido por [Y], haciendo [Z]”. X es lo que conseguiste, Y es la cifra o la prueba, y Z es cómo lo hiciste. Abajo tienes una versión para rellenar, una forma más corta y 30 ejemplos de seis tipos de empleo.",
  top: {
    kind: "template",
    title: "La plantilla XYZ para rellenar",
    intro:
      "Rellena los corchetes para una línea de tu currículum y léela en voz alta. Si ocupa más de dos líneas en la página, usa la forma corta de más abajo.",
    parts: [
      {
        label: "X: el resultado",
        hint: "Qué cambió gracias a ti",
        text: "[verbo de acción en pasado] [lo que mejoraste, construiste, arreglaste o entregaste]",
      },
      {
        label: "Y: la medida",
        hint: "Una cifra, o la escala si no tienes cifra",
        text: "[cuánto, cuántos, en cuánto tiempo o para quién: “para 40 clientes al día”, “de 5 días a 2”]",
      },
      {
        label: "Z: cómo lo hiciste",
        hint: "La habilidad o la acción que le importa al puesto",
        text: "[gerundio + lo que hiciste en concreto, nombrando una herramienta o un método de la oferta si encaja]",
      },
    ],
  },
  sections: [
    {
      id: "where-it-came-from",
      title: "De dónde viene la fórmula XYZ",
      blocks: [
        {
          type: "p",
          text: "La fórmula se atribuye a Laszlo Bock, antiguo responsable de personas de Google, que la compartió como consejo para escribir un currículum mejor ([Inc.](https://www.inc.com/bill-murphy-jr/google-recruiters-say-these-5-resume-tips-including-x-y-z-formula-will-improve-your-odds-of-getting-hired-at-google.html)). En una entrevista con The New York Times la formuló como “I accomplished X, relative to Y, by doing Z” (logré X, en relación con Y, haciendo Z) ([Government Executive](https://www.govexec.com/management/2016/03/google-just-revealed-incredibly-simple-formula-killer-resumes/126536/)).",
        },
        {
          type: "p",
          text: "No es una regla solo para Google. Sirve para cualquier empleo porque te obliga a decir las tres cosas que busca quien lee una línea: qué hiciste, cómo de bien y cómo.",
        },
      ],
    },
    {
      id: "how-to-write-one",
      title: "Cómo escribir una línea XYZ",
      blocks: [
        {
          type: "ol",
          items: [
            "**Parte de una función.** Toma una línea sencilla de tu currículum, como “Gestión de reclamaciones de clientes”.",
            "**Pregúntate “¿y qué?”.** ¿Qué mejoró porque lo hiciste tú? Menos reclamaciones, respuestas más rápidas, un cliente más contento. Eso es X.",
            "**Busca la medida.** Un recuento, un tiempo, dinero, una valoración o la escala (a cuántas personas, con qué frecuencia). Eso es Y.",
            "**Di el cómo.** La acción o la habilidad que hay detrás, a ser posible una que pida la oferta. Eso es Z.",
            "**Cambia el orden si suena mejor.** Las partes pueden ir en cualquier orden. Muchas líneas quedan mejor con el resultado y el cómo juntos: “Reduje las solicitudes de reembolso en un tercio reescribiendo los correos de confirmación de pedido”.",
          ],
        },
        {
          type: "note",
          text: "Todos los ejemplos de abajo son inventados, para mostrar la forma. Pon tus propias cifras reales; nunca te inventes una.",
        },
      ],
    },
    {
      id: "retail-examples",
      title: "Ejemplos de comercio",
      blocks: [
        {
          type: "ul",
          items: [
            "Subí las ventas adicionales en caja de unas 15 a 25 al día ofreciendo pilas y fundas con cada compra de electrónica.",
            "Reduje las colas de caja del fin de semana a menos de 5 minutos formando a 4 personas del almacén para abrir una segunda caja.",
            "Reduje las mermas del pasillo de cosmética en unos 1.200 dólares al trimestre colocando los artículos de más valor a la vista del mostrador.",
            "Terminé el inventario mensual en 2 noches en vez de 3 dividiendo la tienda en zonas y asignando un lector de códigos por zona.",
            "Conseguí la mejor puntuación de la tienda en la encuesta de clientes durante 3 meses seguidos saludando a cada cliente en el primer minuto tras entrar en la sección.",
          ],
        },
      ],
    },
    {
      id: "nursing-examples",
      title: "Ejemplos de enfermería",
      blocks: [
        {
          type: "ul",
          items: [
            "Reduje el tiempo del relevo de turno de unos 40 a 25 minutos implantando una hoja de relevo de una página a pie de cama en una unidad quirúrgica de 30 camas.",
            "Reduje las caídas de pacientes en la unidad de 6 a 2 por trimestre liderando rondas cada hora y comprobaciones de alarmas de cama en pacientes de alto riesgo.",
            "Formé a 12 enfermeros recién titulados en el primer año del programa de tutorías de la unidad creando con la formadora una lista de competencias de 6 semanas.",
            "Pasé de completar la educación al alta con la mayoría de los pacientes a hacerlo con todos añadiendo un paso de comprobación de lo aprendido a la lista de alta.",
            "Detecté 3 errores de medicación antes de su administración en un año verificando a pie de cama los fármacos de alto riesgo con la prescripción.",
          ],
        },
      ],
    },
    {
      id: "teaching-examples",
      title: "Ejemplos de docencia",
      blocks: [
        {
          type: "ul",
          items: [
            "Pasé de cerca de la mitad a dos tercios de mis alumnos de secundaria leyendo al nivel de su curso en un año organizando grupos reducidos de lectura tres veces por semana.",
            "Reduje en un tercio, más o menos, las tareas sin entregar en dos clases de álgebra publicando listas semanales y escribiendo a las familias cada viernes.",
            "Creé una unidad de 10 lecciones sobre ciencia del clima que ahora usan los 4 profesores de ciencias del departamento.",
            "Hice crecer el club extraescolar de robótica de 8 a 30 alumnos presentándonos a una competición regional y captando miembros a la hora del recreo.",
            "Pasé las notas del departamento a un cuaderno de calificaciones online compartido en un trimestre formando a 9 profesores en dos sesiones por la tarde.",
          ],
        },
      ],
    },
    {
      id: "customer-support-examples",
      title: "Ejemplos de atención al cliente",
      blocks: [
        {
          type: "ul",
          items: [
            "Reduje el tiempo de primera respuesta a incidencias por correo de 9 horas a 2 creando respuestas guardadas para las 20 preguntas más frecuentes.",
            "Reduje las incidencias de facturación en unas 150 al mes escribiendo 12 artículos del centro de ayuda sobre facturas y reembolsos.",
            "Mantuve una satisfacción de cliente de 4,8 sobre 5 en más de 2.000 chats haciendo seguimiento de cada chat sin resolver en menos de un día.",
            "Retuve en un trimestre 8 cuentas que habían pedido la baja ofreciendo una llamada de configuración y resolviendo sus problemas de puesta en marcha.",
            "Reduje la formación de agentes nuevos de 4 semanas a 2 grabando una biblioteca de casos reales explicados paso a paso.",
          ],
        },
        {
          type: "p",
          text: `Para un currículum completo de soporte, mira el [ejemplo de currículum de atención al cliente](${examplePath("customer-support")}).`,
        },
      ],
    },
    {
      id: "hospitality-examples",
      title: "Ejemplos de hostelería",
      blocks: [
        {
          type: "ul",
          items: [
            "Subí la nota de las reseñas online del hotel de 4,1 a 4,5 en un año respondiendo a cada reseña y resolviendo con el equipo de limpieza las 3 quejas más repetidas.",
            "Reduje los tiempos de espera de los pedidos en cocina los viernes por la noche de 22 a 15 minutos reorganizando la línea en puestos de preparación y de emplatado.",
            "Bajé el desperdicio de comida semanal en unos 300 dólares pasando a niveles de existencias diarios y al etiquetado de lo primero que entra, primero que sale.",
            "Cerré 14 eventos privados en una temporada creando un menú de eventos sencillo y respondiendo cada consulta el mismo día.",
            "Formé a 10 personas nuevas de sala en un verano escribiendo una guía de carta y vinos de 2 páginas y emparejando a cada una con alguien veterano.",
          ],
        },
      ],
    },
    {
      id: "software-and-data-examples",
      title: "Ejemplos de software y datos",
      blocks: [
        {
          type: "ul",
          items: [
            "Reduje el tiempo de carga de la página de pago de 3,2 a 1,4 segundos con carga diferida de imágenes y eliminando dos scripts sin uso.",
            "Eliminé los cobros duplicados durante las caídas del sistema de pagos llevando los reintentos a una cola con claves de idempotencia.",
            "Ahorré al equipo de analítica unas 6 horas a la semana sustituyendo un informe manual en Excel por un panel programado con SQL y Looker.",
            "Pasé de varias cargas nocturnas de datos fallidas al mes a ninguna en un trimestre añadiendo al pipeline comprobaciones de número de filas y alertas.",
            "Lancé el modo sin conexión de la app móvil 2 semanas antes de lo previsto dividiendo el trabajo en 5 versiones pequeñas tras feature flags.",
          ],
        },
        {
          type: "p",
          text: `Mira ejemplos completos de [ingeniero de software](${examplePath("software-engineer")}) y de [analista de datos](${examplePath("data-analyst")}).`,
        },
      ],
    },
    {
      id: "short-form",
      title: "Cuando la XYZ queda demasiado larga: la forma corta",
      blocks: [
        {
          type: "p",
          text: "Una línea XYZ completa puede ocupar tres líneas en la página. Cuando pase, quédate con el resultado y la medida, y reduce el cómo a unas pocas palabras:",
        },
        {
          type: "example",
          title: "Completa y corta",
          context: "La misma línea inventada, de dos maneras",
          text: "Completa: Reduje el tiempo de primera respuesta a incidencias por correo de 9 horas a 2 creando respuestas guardadas para las 20 preguntas más frecuentes y enviando las incidencias de facturación a una cola aparte. Corta: Reduje el tiempo de primera respuesta de 9 horas a 2 con respuestas guardadas y reparto de incidencias.",
          why: "La forma corta conserva la cifra y el método, que es lo que busca quien lee en diagonal, y quita el detalle que puedes explicar en la entrevista de trabajo.",
        },
      ],
    },
    {
      id: "xyz-vs-star-vs-car",
      title: "XYZ, STAR y CAR",
      blocks: [
        {
          type: "table",
          caption: "Tres fórmulas y para qué sirve cada una",
          head: ["Fórmula", "Partes", "Mejor para"],
          rows: [
            ["XYZ", "Resultado, medida, cómo", "Líneas del currículum"],
            [
              "CAR",
              "Reto (challenge), acción, resultado",
              "Líneas del currículum con un problema que merece nombrarse",
            ],
            [
              "STAR",
              "Situación, tarea, acción, resultado",
              "Respuestas habladas en una entrevista",
            ],
          ],
        },
        {
          type: "p",
          text: "Todas dicen lo mismo de formas distintas: qué hiciste y qué salió de ello. La XYZ es la más compacta, por eso encaja en una línea. La STAR deja sitio para el contexto, por eso encaja en una respuesta de entrevista.",
        },
      ],
    },
    {
      id: "no-number",
      title: "¿No tienes una cifra que usar?",
      blocks: [
        {
          type: "p",
          text: `No todos los empleos tienen un panel de métricas. Y puede ser la escala en vez de un resultado: a cuántas personas atendiste, con qué frecuencia, de qué tamaño era el presupuesto, cuántas sedes. “Di apoyo a 30 profesores” o “en un restaurante con capacidad para 120 personas” dan una idea del tamaño. Las estimaciones valen si las marcas (“unos”, “aproximadamente”) y podrías explicar de dónde salen. Para más formas de encontrar una cifra, mira [cómo cuantificar logros en tu CV si no tienes cifras](${blogPath("quantify-resume-without-numbers")}).`,
        },
      ],
    },
    {
      id: "test-your-lines",
      title: "Pon a prueba tus líneas",
      blocks: [
        {
          type: "tool",
          tool: "bulletChecker",
          text: "Pega tus líneas en el revisor de logros gratuito. Marca las que empiezan flojas, no dicen el resultado o tiran de frases hechas, para que sepas cuáles necesitan la fórmula XYZ.",
        },
        {
          type: "p",
          text: `Con una cuenta gratuita de Otto también tienes ${PLANS.free.limits.fix} mejoras de línea con IA al mes en el [creador de currículum](${SEO_PATHS.resumeBuilder}). Para ver por qué importan las líneas centradas en resultados cuando no te responden, lee [¿por qué no me llaman para entrevistas?](${blogPath("why-am-i-not-getting-interviews")}).`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "¿Qué es la fórmula XYZ del currículum?",
      answer:
        "Es un patrón para una línea del currículum: “Logré [X], medido por [Y], haciendo [Z]”. X es el resultado, Y es la cifra o la prueba, y Z es la acción o la habilidad que hay detrás.",
    },
    {
      question: "¿Quién creó la fórmula XYZ?",
      answer:
        "Se atribuye a Laszlo Bock, antiguo responsable de personas de Google, que la compartió como consejo para el currículum y la describió en una entrevista con The New York Times como “I accomplished X, relative to Y, by doing Z”.",
    },
    {
      question: "¿Todas las líneas tienen que seguir la fórmula XYZ?",
      answer:
        "No. Úsala en tus líneas más fuertes, sobre todo las dos o tres primeras de cada empleo. Alrededor caben unas pocas líneas cortas sobre alcance o herramientas.",
    },
    {
      question: "¿Sirve la fórmula XYZ para un CV en inglés?",
      answer:
        "Sí. Funciona igual en un CV en español que en un resume en inglés; lo que suele cambiar es la extensión, los nombres de las secciones y si se pone foto o no.",
    },
    {
      question: "¿Y si mis resultados fueron trabajo en equipo?",
      answer:
        "Dilo y nombra tu parte: “Ayudé a reducir los tiempos de espera en cocina de 22 a 15 minutos rediseñando con el jefe de cocina la distribución del puesto de preparación”. Atribuirte tú solo el resultado de un equipo se nota fácilmente en una entrevista.",
    },
  ],
  tools: ["bulletChecker", "aiResumeCheck", "jobMatch"],
  related: [
    "quantify-resume-without-numbers",
    "resume-for-ai-screening",
    "why-am-i-not-getting-interviews",
  ],
};

export default article;
