import { BLOG_AUTHOR } from "../../author";
import type { BlogArticle } from "../../types";
import { SEO_PATHS } from "../../../paths";

const article: BlogArticle = {
  slug: "tell-me-about-yourself",
  title: "Cómo responder a “Háblame de ti” (con plantilla)",
  crumb: "Háblame de ti",
  description:
    "Cómo responder a “Háblame de ti” en una entrevista de trabajo: plantilla de presente, pasado y futuro, y ejemplos para primer empleo y cambio de carrera.",
  topic: "Entrevistas",
  published: "2026-12-14",
  updated: "2026-12-14",
  author: BLOG_AUTHOR,
  lead: "Suele ser la primera pregunta de la entrevista de trabajo, y la más fácil para irse por las ramas. Una buena respuesta es corta: quién eres hoy en el trabajo, cómo llegaste hasta aquí y por qué quieres este puesto.",
  top: {
    kind: "template",
    title: "La plantilla de presente, pasado y futuro",
    intro:
      "Rellena los corchetes con tus propios datos y luego dilo en voz alta. Apunta a un minuto, más o menos.",
    parts: [
      {
        label: "Presente",
        hint: "Dónde estás ahora",
        text: "Soy [tu puesto o área] en [empresa o tipo de equipo], donde [lo principal que haces]. Hace poco [un resultado o proyecto, con una cifra real si la tienes].",
      },
      {
        label: "Pasado",
        hint: "Cómo llegaste hasta aquí",
        text: "Antes de eso, [trabajo anterior, estudios o trayectoria], donde [la habilidad o experiencia que más pide este puesto]. Ahí aprendí [lo que te enseñó y que importa aquí].",
      },
      {
        label: "Futuro",
        hint: "Por qué este puesto",
        text: "Ahora busco [el tipo de puesto que quieres] porque [tu motivo real]. Esta vacante me llamó la atención porque [algo concreto de la oferta o de la empresa], y puedo aportar [el punto fuerte que encaja].",
      },
    ],
  },
  sections: [
    {
      id: "what-they-want",
      title: "Qué quiere escuchar quien te entrevista",
      blocks: [
        {
          type: "p",
          text: "La pregunta parece muy abierta, pero nadie te está pidiendo tu biografía. Quien entrevista suele fijarse en tres cosas:",
        },
        {
          type: "ul",
          items: [
            "**Un resumen rápido de tu trayectoria**, para saber sobre qué parte de tu experiencia preguntar después.",
            "**Cómo te comunicas**: si sabes explicarte con claridad y en poco tiempo, sin notas.",
            "**Por qué estás ahí**: qué buscas ahora y si encaja con este puesto.",
          ],
        },
        {
          type: "p",
          text: "La misma pregunta llega con otras palabras: “Cuéntame sobre tu trayectoria”, “Háblanos un poco de ti”, “Repasa tu currículum conmigo” o simplemente “Preséntate”. La plantilla sirve para todas.",
        },
      ],
    },
    {
      id: "how-to-fill-it-in",
      title: "Cómo rellenar la plantilla",
      blocks: [
        {
          type: "ol",
          items: [
            `**Parte de la oferta de empleo.** Elige las dos o tres cosas que más pide y asegúrate de que tu respuesta toque al menos una. La [comprobación de compatibilidad con la oferta](${SEO_PATHS.jobMatch}), gratuita, muestra qué habilidades nombra la oferta y cuáles aparecen en tu CV.`,
            "**Elige una prueba.** Un proyecto, un resultado o un momento que demuestre la habilidad que más necesitan. Usa una cifra real si la tienes. Si no, describe el alcance: quién usaba tu trabajo o con cuántas personas trabajabas.",
            "**Escríbela y luego recorta.** Léela en voz alta con un cronómetro. Si pasa bastante del minuto, acorta primero el pasado; suele ser lo más fácil de recortar.",
            "**Aprende la estructura, no las palabras.** Recuerda las tres partes y tu prueba, y dilo cada vez con tus propias palabras.",
            "**Termina en este puesto.** Cierra con por qué quieres esta vacante. Así le das a quien entrevista una siguiente pregunta fácil.",
          ],
        },
        {
          type: "table",
          caption: "Qué va en cada parte",
          head: ["Parte", "Qué decir", "Extensión"],
          rows: [
            [
              "Presente",
              "Tu puesto actual o tus estudios, y un resultado reciente",
              "Dos o tres frases",
            ],
            [
              "Pasado",
              "La experiencia que te trajo aquí y encaja con el puesto",
              "Dos o tres frases",
            ],
            ["Futuro", "Qué buscas ahora y por qué esta vacante", "Una o dos frases"],
          ],
        },
        {
          type: "p",
          text: "**¿Es tu primer empleo?** Tu presente puede ser tu carrera, el proyecto o trabajo de fin de grado, unas prácticas o un trabajo a media jornada. **¿Cambias de carrera?** Usa el pasado para nombrar las habilidades que te llevas y el futuro para explicar el cambio.",
        },
      ],
    },
    {
      id: "examples",
      title: "Ejemplos de respuesta",
      blocks: [
        {
          type: "note",
          text: "Las personas y los detalles de estos ejemplos son inventados. Toma la forma y el tono, y cámbialos por tus propios datos.",
        },
        {
          type: "example",
          title: "Recién graduada",
          context: "Se postula a un puesto de analista de datos junior",
          text: "Acabo de terminar Economía, y lo que más disfruté de la carrera fue trabajar con datos. En mi proyecto final limpié tres años de viajes del sistema de bicicletas públicas de mi ciudad con SQL y Python, y monté un panel que mostraba qué estaciones se quedaban antes sin bicis. Antes de eso hice prácticas en la oficina de admisiones de mi universidad, donde automaticé en Excel un informe semanal de matrículas que a una compañera le llevaba casi toda una mañana. Ahí me di cuenta de que me gusta convertir datos desordenados en algo que la gente usa de verdad. Ahora busco un puesto de analista junior para dedicarme a eso a tiempo completo, y esta vacante me llamó la atención porque su equipo prepara los informes que el personal de operaciones usa a diario.",
          why: "Empieza con un proyecto real en lugar de adjetivos, nombra las herramientas que pide la oferta y termina en lo que hace este equipo.",
        },
        {
          type: "example",
          title: "Cambio de carrera",
          context: "Un profesor que pasa a atención al cliente (customer success)",
          text: "Llevo seis años dando clases de ciencias en secundaria, y en lo que mejor me desenvuelvo es en ayudar a la gente a sentirse cómoda con algo nuevo. El año pasado dirigí el paso de mi departamento a una nueva plataforma educativa: formé a 14 docentes, escribí las guías de uso y resolví sus dudas durante todo el primer trimestre. Antes de dar clases trabajé en comercio, así que también conozco el lado del cliente. Me paso a customer success porque acompañar a la gente al empezar y detectar dónde se atasca es lo que más he disfrutado. Esta vacante me interesó porque se centra en la incorporación de colegios, donde las dos partes de mi experiencia son útiles.",
          why: "Nombra el cambio desde el principio y lo respalda con un ejemplo de la habilidad que más necesita el nuevo puesto. La frase sobre el comercio suma experiencia con clientes en una sola línea.",
        },
        {
          type: "example",
          title: "Perfil con experiencia",
          context: "Una ingeniera de backend sénior",
          text: "Soy ingeniera de backend con ocho años de experiencia; ahora trabajo en una empresa de pagos, donde dirijo un equipo de cuatro personas responsable de nuestra API de pago. El proyecto del que estoy más orgullosa fue pasar los reintentos de cobro a una cola, lo que acabó con los cobros duplicados que veíamos durante las caídas y hizo las guardias mucho más tranquilas. Antes pasé tres años en una agencia creando APIs para clientes de sectores muy distintos, lo que me enseñó a aprender rápido un dominio nuevo. Ahora busco un puesto sénior donde pueda encargarme de un sistema de principio a fin y acompañar a otros ingenieros. Me interesa este equipo porque están rehaciendo su plataforma de facturación, algo muy parecido a lo que he estado haciendo.",
          why: "Da el alcance en una línea, lo demuestra con un proyecto y su resultado, y conecta lo anterior con lo que este equipo construye ahora.",
        },
      ],
    },
    {
      id: "mistakes",
      title: "Errores comunes que debes evitar",
      blocks: [
        {
          type: "ul",
          items: [
            "**Leerles tu currículum.** Ya lo han visto. Elige lo que importa para este puesto y conéctalo.",
            "**Empezar por el principio de todo.** Empieza por dónde estás ahora y retrocede solo lo que sea útil.",
            "**Contar demasiado de tu vida privada.** Habla de trabajo. Un detalle personal breve está bien si se relaciona con el puesto, pero evita la familia, la salud, la religión y otros datos privados. En España y Latinoamérica a veces preguntan por tu situación personal: puedes responder con una frase y volver a lo profesional.",
            "**Quedarte en lo vago.** “Soy trabajador y me gusta el trabajo en equipo” dice poco. Un ejemplo concreto dice más que una lista de adjetivos.",
            "**Alargarte.** Si pasas de dos minutos, cierra y deja que pregunten. Ya profundizarán en lo que les interese.",
            "**Usar la misma respuesta para todo.** Mantén la estructura, pero cambia la prueba y el “por qué este puesto” en cada entrevista.",
            "**No decir por qué quieres este trabajo.** Sin la última parte, la respuesta se corta de golpe. Con ella, quien entrevista sabe por dónde seguir.",
          ],
        },
      ],
    },
    {
      id: "adjust-it",
      title: "Adáptala a quién te pregunta",
      blocks: [
        {
          type: "ul",
          items: [
            "**Primera llamada con selección de personal:** hazla más corta y deja claro qué tipo de puesto buscas. El reclutador suele comprobar el encaje básico antes de que conozcas al equipo.",
            "**Responsable de contratación:** dedica más de tu minuto a resultados y a cómo trabajas con otras personas.",
            "**Entrevista técnica:** añade algo más de detalle sobre las herramientas y los sistemas con los que has trabajado, porque es ahí donde probablemente profundicen.",
            "**Panel de varias personas:** díselo a toda la sala y mantenlo tan breve como si fuera una sola persona.",
            "**Un hueco en el CV o un despido:** si sale, dilo en una frase sencilla y sigue. Por ejemplo: “Mi puesto se eliminó en una reorganización en marzo y desde entonces he estado terminando un certificado en gestión de proyectos”.",
          ],
        },
      ],
    },
    {
      id: "practice",
      title: "Practícala en voz alta",
      blocks: [
        {
          type: "p",
          text: "Di tu respuesta en voz alta varias veces antes de la entrevista, a una amistad o grabándote con el teléfono. Fíjate en las muletillas, en la parte que se alarga y en si tu última frase te conecta claramente con el puesto.",
        },
        {
          type: "tool",
          tool: "jobMatch",
          text: "Antes de practicar, pega la oferta y tu currículum en la comprobación de compatibilidad gratuita. Te muestra qué habilidades nombra la oferta, para que tu prueba sea una de ellas.",
        },
        {
          type: "p",
          text: `¿Sigues enviando candidaturas? Asegúrate de que tu CV cuenta la misma historia que tu respuesta, porque quien entrevista suele tenerlo delante. El [revisor de currículum](${SEO_PATHS.resumeChecker}) gratuito muestra el texto que el software de selección extrae de tu archivo, para que compruebes que se lee como esperas.`,
        },
      ],
    },
  ],
  faq: [
    {
      question: "¿Cuánto debe durar mi respuesta a “Háblame de ti”?",
      answer:
        "Un minuto es un buen objetivo; intenta no pasar de dos. Es suficiente para cubrir presente, pasado y futuro con un ejemplo, y lo bastante corto para que te pregunten por lo que les interese.",
    },
    {
      question: "¿Debo hablar de mi vida personal?",
      answer:
        "En general, no. Céntrate en tu trabajo y en este puesto. Un detalle personal breve está bien si se relaciona con el puesto, como una afición ligada al producto, pero evita la familia, la salud, la religión y otros datos privados.",
    },
    {
      question: "¿“Repasa tu currículum conmigo” es la misma pregunta?",
      answer:
        "Casi. Usa la misma estructura de presente, pasado y futuro, y sigue un poco más el orden de tu CV. Aun así, elige lo que importa para este puesto en lugar de recorrer cada línea.",
    },
    {
      question: "¿Y si no tengo mucha experiencia laboral?",
      answer:
        "Empieza por lo que sí has hecho: estudios, proyectos, prácticas, voluntariado o trabajos a media jornada. Elige uno y di qué hiciste y qué resultado tuvo. Luego di qué quieres hacer en este puesto y por qué te atrae.",
    },
    {
      question: "¿Cómo explico un cambio de carrera en mi respuesta?",
      answer:
        "Nombra el cambio en una frase y conecta tu trabajo anterior con el nuevo puesto mediante una o dos habilidades que te llevas, con un ejemplo. Termina con por qué das el paso ahora y por qué encaja este trabajo.",
    },
    {
      question: "¿Debo memorizar mi respuesta palabra por palabra?",
      answer:
        "No. Memoriza las tres partes y tu ejemplo principal, y practica en voz alta hasta que te salga con naturalidad. Un guion literal suele sonar ensayado, y una frase olvidada puede descolocarte.",
    },
  ],
  tools: ["jobMatch", "resumeChecker", "bulletChecker"],
  related: [],
};

export default article;
