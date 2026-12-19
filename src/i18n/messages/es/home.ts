import type { Messages } from "..";
import type { Translation } from "../../types";

// The buyer questions llms-full.txt answers for the home page, in Spanish.
export default {
  faq: {
    items: {
      matches: {
        question: "¿Otto encuentra ofertas que encajan con mi currículum?",
        answer:
          "Sí. Cada día Otto lee las ofertas abiertas de las páginas de empleo de las empresas y de fuentes públicas de empleo, y las compara con tu currículum. Llegan una a una, como tarjetas: desliza a la derecha para guardar una oferta y a la izquierda para pasar, y Otto te pregunta por qué para aprender lo que no quieres. Free te muestra cada día tus {matches} ofertas más cercanas; {pro} te las muestra todas.",
      },
      apply: {
        question: "¿Otto se postula a ofertas por mí?",
        answer:
          "No, a propósito. Con {pro}, Otto rellena la solicitud con tu currículum en el propio formulario de la oferta y redacta respuestas a sus preguntas. Tú lo revisas todo y pulsas Enviar, así que no se envía nada que no hayas leído.",
      },
      free: {
        question: "¿De verdad es gratis descargar?",
        answer:
          "Sí. La edición, las revisiones del reclutador y las descargas en PDF son gratis, sin muro de pago en el último paso, y Free incluye {fixes} correcciones de línea y {tailors} versiones adaptadas al mes con Otto. Pro suma todos los enlaces para postular, el resto de la ayuda con IA de Otto, más formatos, más currículums y descargas en Word.",
      },
      ats: {
        question: "¿Qué es un ATS?",
        answer:
          "Un sistema de seguimiento de candidatos (applicant tracking system): el software que usa la mayoría de los empleadores para recibir y ordenar postulaciones. Lee el texto de tu archivo, y los diseños llamativos pueden desordenarlo. Otto te muestra exactamente lo que lee.",
      },
      invent: {
        question: "¿Otto inventará cosas en mi currículum?",
        answer:
          "No. Otto te pide datos, como cifras y resultados, y solo usa lo que le dices. Revisas cada cambio antes de que entre en tu currículum.",
      },
      talk: {
        question: "¿Puedo hablar en vez de escribir?",
        answer:
          "Sí. Los cuadros donde le escribes a Otto tienen un micrófono, incluidas las preguntas de Otto cuando corrige una línea. Presiónalo y habla, y vuelve a presionarlo cuando termines. Funciona en cualquier navegador moderno. En algunos navegadores, como Brave y Firefox, tendrás que iniciar sesión. Otto guarda solo el texto.",
      },
      account: {
        question: "¿Necesito una cuenta?",
        answer:
          "No para revisar, editar o descargar. Los respaldos, las {fixes} correcciones de línea y las {tailors} versiones adaptadas de Otto al mes necesitan una cuenta gratis: inicia sesión con Google o con un código de 6 dígitos que te llega por correo, sin contraseña. El resto de la ayuda con IA de Otto y la lista completa de empleos compatibles (Free muestra tus {matches} más cercanos) vienen con {pro}. {trialHeadline}: {trialSentence}",
      },
      data: {
        question: "¿Dónde se guardan mis datos?",
        answer:
          "Tus currículums se guardan en tu navegador. Si inicias sesión, también guardamos un respaldo para que puedas abrirlos en cualquier dispositivo. Leemos los archivos que subes para obtener el texto y luego los descartamos. Los detalles están en nuestra <link>política de privacidad</link>.",
      },
      cancel: {
        question: "¿Puedo cancelar cuando quiera?",
        answer:
          "Sí. Cancela tu plan desde la página de tu cuenta cuando quieras. Lo conservas hasta el final del período que pagaste, y no se te vuelve a cobrar.",
      },
      anyJob: {
        question: "¿Sirve para cualquier empleo?",
        answer:
          "Sí, desde tu primer empleo hasta puestos sénior, en cualquier área. La adaptación funciona con cualquier oferta de empleo que pegues. Otto lee mejor los currículums escritos en inglés. Los <link>ejemplos de currículum</link> muestran {count} empleos, desde recién egresados hasta ventas.",
      },
    },
  },
} satisfies Translation<Messages["home"]>;
