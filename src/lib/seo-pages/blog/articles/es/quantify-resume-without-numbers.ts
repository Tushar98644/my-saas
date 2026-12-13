import { PLANS } from "@/config/plans";
import { SEO_PATHS, blogPath, examplePath } from "../../../paths";
import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";

const article: BlogArticle = {
  slug: "quantify-resume-without-numbers",
  title: "Cómo cuantificar logros en tu CV si no tienes cifras",
  crumb: "Cuantificar logros en el CV",
  description:
    "¿Sin cifras de ventas ni KPI? Cómo cuantificar logros en tu currículum: qué contar en seis empleos, estimaciones honestas, ejemplos y un revisor gratis.",
  topic: "Currículum",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Todas las guías de currículum dicen “añade cifras”, un consejo fácil si trabajas en ventas. Si nadie te pasa un informe, los números siguen ahí: a cuántas personas atendiste, con qué frecuencia, de qué tamaño, en cuánto tiempo. Aquí tienes dónde encontrarlos y qué escribir cuando de verdad no hay ninguno.",
  top: {
    kind: "checklist",
    title: "Cinco tipos de cifras que ya tienes",
    intro:
      "Repasa tu último empleo con estas cinco preguntas. Apunta todas las respuestas, aunque sean aproximadas, antes de escribir una sola línea.",
    items: [
      "Cuántos: personas atendidas, incidencias cerradas, artículos repuestos, alumnos, pacientes, expedientes gestionados.",
      "Con qué frecuencia: por turno, al día, a la semana, cada trimestre.",
      "De qué tamaño: presupuesto, tamaño de la clase o del equipo, tamaño de la tienda, número de sedes, tamaño de una lista o base de datos.",
      "En cuánto tiempo: plazos de entrega, tiempo ahorrado, fechas límite cumplidas, lo rápido que te dieron más responsabilidad.",
      "Puesto o selección: mejor vendedor de un equipo de 12, elegido para formar a los nuevos, llamado de nuevo para una segunda temporada.",
    ],
  },
  sections: [
    {
      id: "number-finder",
      title: "Buscador de cifras: qué contar en seis empleos",
      blocks: [
        {
          type: "p",
          text: "Busca tu empleo, o el más parecido, y mira qué se suele poder contar. Las líneas de ejemplo son inventadas, para enseñar la forma.",
        },
        {
          type: "table",
          caption: "Qué puedes contar, según el empleo",
          head: ["Empleo", "Qué puedes contar", "Línea de ejemplo (inventada)"],
          rows: [
            [
              "Comercio",
              "Clientes por turno, caja del día, artículos repuestos, devoluciones gestionadas, tamaño del equipo",
              "Atendí a unos 120 clientes por turno en la caja con más movimiento de la tienda",
            ],
            [
              "Enfermería",
              "Pacientes por turno, camas de la unidad, ingresos, enfermeros nuevos tutelados",
              "Atendí a 5 o 6 pacientes por turno en una unidad médico-quirúrgica de 32 camas",
            ],
            [
              "Docencia",
              "Alumnos, grupos, cursos, reuniones con familias, programas organizados",
              "Di clase de biología a 4 grupos de secundaria, unos 110 alumnos al año",
            ],
            [
              "Atención al cliente",
              "Incidencias al día, canales, tiempo de respuesta, artículos de ayuda escritos",
              "Cerré unas 40 incidencias al día por chat y correo para 2 productos",
            ],
            [
              "Hostelería",
              "Comensales por noche, mesas, eventos, personas formadas",
              "Serví de 60 a 80 comensales por noche en un restaurante con capacidad para 90 personas",
            ],
            [
              "Software",
              "Usuarios, peticiones, tiempo de compilación o de carga, incidentes, servicios a tu cargo",
              "Reduje la compilación nocturna de unos 40 a 15 minutos para un equipo de 20 ingenieros",
            ],
          ],
        },
      ],
    },
    {
      id: "ranges-and-estimates",
      title: "Los rangos y las estimaciones honestas valen",
      blocks: [
        {
          type: "p",
          text: "No necesitas un informe para usar una cifra. Necesitas poder explicarla. “Unas 40 incidencias al día” es honesto si así era un día normal. Los rangos (“5 o 6 pacientes”), los números redondos (“unos 300 seguidores”) y los mínimos (“más de 200 eventos”) funcionan.",
        },
        {
          type: "p",
          text: "**La prueba de la entrevista de trabajo:** si alguien te preguntara “¿de dónde sale esa cifra?”, ¿podrías responder en una frase? “Solía tener cinco o seis pacientes, más en el turno de noche” la pasa. Una cifra que no puedes explicar no va en el currículum.",
        },
      ],
    },
    {
      id: "before-and-after",
      title: "Líneas antes y después",
      blocks: [
        {
          type: "note",
          text: "Estas líneas son inventadas. Úsalas para ver la forma y luego pon tus propias cifras reales.",
        },
        {
          type: "example",
          title: "Comercio",
          context: "Vendedor de tienda",
          text: "Antes: Responsable de atender a los clientes y mantener la tienda ordenada. Después: Atendí a unos 120 clientes por turno y reorganicé 6 pasillos cada semana antes de que llegara la mercancía nueva.",
          why: "“Responsable de” se convierte en lo que hiciste, con cuántos y con qué frecuencia.",
        },
        {
          type: "example",
          title: "Asistente administrativo",
          context: "Apoyo de oficina",
          text: "Antes: Gestión de agendas de directivos. Después: Gestioné las agendas de 3 directivos y organicé unas 25 reuniones a la semana en 2 husos horarios.",
          why: "La tarea es la misma; el alcance la hace real.",
        },
        {
          type: "example",
          title: "Docencia",
          context: "Profesor de secundaria",
          text: "Antes: Llevé un club extraescolar. Después: Puse en marcha un club extraescolar de programación que pasó de 6 a 22 alumnos en su primer año.",
          why: "Una cifra de antes y otra de después muestran crecimiento sin necesitar notas de exámenes.",
        },
        {
          type: "example",
          title: "Atención al cliente",
          context: "Especialista de soporte",
          text: "Antes: Redacción de artículos de ayuda. Después: Escribí 12 artículos de ayuda sobre facturación que el equipo enlaza ahora en sus respuestas en vez de volver a escribirlas.",
          why: "Cuántos, más quién usa tu trabajo, sustituye a una cifra que no tienes.",
        },
      ],
    },
    {
      id: "no-number",
      title: "Cuando de verdad no hay cifra",
      blocks: [
        {
          type: "p",
          text: "Hay trabajo que no se cuenta bien. Aun así puedes hacer concreta una línea con uno de estos recursos:",
        },
        {
          type: "ul",
          items: [
            "**Alcance:** a quién o a qué llegó. “para las 4 oficinas regionales”, “para todo el colegio”.",
            "**Quién lo usó:** “una lista de comprobación que ahora recibe cada persona nueva el primer día”.",
            "**Antes y después:** “cambié la hoja de inscripción en papel por un formulario compartido, y nadie volvió a reservar dos veces la misma sala”.",
            "**Reconocimiento o selección:** “elegido para formar al personal nuevo”, “mencionado en el informe trimestral de opiniones de clientes”.",
            "**Primeras veces:** “la primera persona del equipo en…”, “monté el primer punto de recogida de pedidos online de la tienda”.",
          ],
        },
      ],
    },
    {
      id: "words-that-hide",
      title: "Palabras que esconden lo que hiciste",
      blocks: [
        {
          type: "p",
          text: "Que falte una cifra suele delatar un verbo vago. Estas expresiones describen un puesto, no una acción, así que no hay nada que contar:",
        },
        {
          type: "table",
          caption: "Comienzos vagos y qué escribir en su lugar",
          head: ["En vez de", "Di lo que hiciste de verdad"],
          rows: [
            [
              "Responsable de los horarios",
              "Organicé los turnos de 14 empleados a tiempo parcial en 3 franjas",
            ],
            [
              "Colaboré en el lanzamiento",
              "Escribí los correos del lanzamiento y respondí las dudas del primer día",
            ],
            [
              "Atención a clientes",
              "Respondí unas 50 llamadas al día sobre pedidos y devoluciones",
            ],
            ["Trabajé en la web", "Rehíce la página de contacto y arreglé 30 enlaces rotos"],
            [
              "Participé en la selección de personal",
              "Entrevisté a 10 candidatos y les hice las pruebas técnicas",
            ],
          ],
        },
        {
          type: "p",
          text: `Si la acción sigue costando concretarla, apunta lo que hacías un martes normal, hora a hora. Las respuestas suelen traer cifras. ¿Adaptas el CV a una oferta concreta? [Adaptar tu currículum con ChatGPT](${blogPath("tailor-resume-with-chatgpt")}) explica cómo poner esas líneas con las palabras de la oferta sin inventar nada.`,
        },
      ],
    },
    {
      id: "not-every-line",
      title: "No todas las líneas necesitan una cifra",
      blocks: [
        {
          type: "p",
          text: "Un currículum en el que cada línea acaba en un número parece una hoja de cálculo, y hace pensar cuáles están inflados. Pon cifras donde muestran tamaño o resultados. Deja que otras líneas muestren una habilidad, una herramienta o una responsabilidad, sin más. Unas pocas cifras sólidas y ciertas por empleo valen más que un número en cada línea.",
        },
        {
          type: "p",
          text: `Para ver cómo queda en una página completa, mira los [ejemplos de currículum](${SEO_PATHS.resumeExamples}), como los de [atención al cliente](${examplePath("customer-support")}) y [asistente administrativo](${examplePath("administrative-assistant")}).`,
        },
      ],
    },
    {
      id: "test-your-lines",
      title: "Prueba tres líneas ahora",
      blocks: [
        {
          type: "tool",
          tool: "bulletChecker",
          text: "Pega tres líneas de tu currículum en el revisor de logros gratuito. Te muestra cuáles empiezan flojas, no dicen el resultado o tiran de frases hechas.",
        },
        {
          type: "p",
          text: `¿Quieres ayuda para reescribir las flojas? Una cuenta gratuita de Otto incluye ${PLANS.free.limits.fix} mejoras de línea con IA al mes en el [creador de currículum](${SEO_PATHS.resumeBuilder}); ${PLANS.pro.name} incluye ${PLANS.pro.limits.fix}. Compara cada sugerencia con lo que pasó de verdad antes de quedártela.`,
        },
        {
          type: "p",
          text: `Después revisa el archivo entero con el [revisor de currículum](${SEO_PATHS.resumeChecker}) gratuito para ver el texto que extrae de él el software de selección.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "¿Cómo cuantifico mi currículum si en mi trabajo no hay cifras?",
      answer:
        "Cuenta lo que gestionaste: personas, tareas, artículos o peticiones, y con qué frecuencia. Si nada se cuenta bien, describe el alcance, quién usó tu trabajo o qué cambió después de que lo hicieras.",
    },
    {
      question: "¿Puedo poner cifras aproximadas en el CV?",
      answer:
        "Sí, si la estimación es honesta y puedes explicarla. Usa “unos”, un rango o “más de”. No redondees por encima de lo que era de verdad una semana normal.",
    },
    {
      question: "¿Y si mis cifras son confidenciales?",
      answer:
        "Describe la escala sin la cifra: “para el mayor cliente de la empresa”, “un presupuesto de siete cifras” si es un dato público, o un cambio en términos relativos como “reduje la espera más o menos a la mitad”.",
    },
    {
      question: "¿Cuántas líneas del currículum deberían llevar cifras?",
      answer:
        "No hay un número fijo. Busca unas pocas cifras sólidas en cada empleo reciente, donde muestren tamaño o resultados, y deja que las demás líneas describan habilidades sin más.",
    },
    {
      question: "¿Está mal poner “responsable de” en el currículum?",
      answer:
        "Es flojo, porque nombra una función, no lo que hiciste con ella. Cámbialo por un verbo de acción y lo que salió de él: “Organicé los turnos de 14 empleados” en vez de “Responsable de los horarios”.",
    },
  ],
  tools: ["bulletChecker", "resumeChecker", "aiResumeCheck"],
  related: [
    "tailor-resume-with-chatgpt",
    "entry-level-jobs-requiring-experience",
    "can-ats-read-pdf",
  ],
};

export default article;
