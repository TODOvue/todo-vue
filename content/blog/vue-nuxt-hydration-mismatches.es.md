---
title: "Cómo diagnosticar y corregir errores de hidratación en Vue y Nuxt"
description: "Localiza la primera diferencia entre el HTML del servidor, el DOM del navegador y la vista que espera Vue. Comprueba la corrección con la misma carga directa que produjo el aviso."
date: "2026-12-10T22:25:44.931Z"
updatedAt: "2026-12-10T22:25:44.931Z"
draft: false
locale: es
author: TODOvue
tags:
  - tag: SSR
    color: "#0E9AA7"
  - tag: Depuración
    color: "#C44569"
  - tag: Guías
    color: "#42B983"
cover: "https://res.cloudinary.com/denj4fg7f/image/upload/v1796946967/vue-nuxt-hydration-mismatches_ytysxm.png"
coverAlt: "Comparación del HTML del servidor, el DOM del navegador y la estructura que Vue espera al hidratar la página"
coverCaption: "Tres vistas del mismo elemento durante la carga inicial."
keywords:
  - errores de hidratación en Vue y Nuxt
  - hidratación en Vue 3
  - depuración de SSR en Nuxt 4
  - payload de Nuxt
  - useFetch durante la hidratación
schemaOrg:
  - type: BlogPosting
    headline: "Cómo diagnosticar y corregir errores de hidratación en Vue y Nuxt"
    author:
      type: Person
      name: TODOvue
    datePublished: "2026-12-10T22:25:44.931Z"
lab:
  title: "Diagnostica una carga directa con fragmento"
  goal: "Explica por qué cambia la etiqueta de la ruta y corrígela conservando el texto inicial y el comportamiento de los detalles."
  tasks:
    - "Usa el código inicial como componente hijo dentro de la raíz única de una página Nuxt 4 con SSR. Debe haber un solo elemento con el identificador details."
    - "Abre directamente la misma ruta sin parámetros, primero sin fragmento y después con #details. En cada visita, guarda la petición del documento, la etiqueta de la respuesta, la etiqueta visible y el primer aviso si aparece."
    - "Cambia solo la interpolación de la etiqueta para mostrar la ruta. Conserva la lectura del fragmento después del montaje y repite las dos cargas."
    - "Comprueba en cada visita que la etiqueta coincide con el HTML de esa carga y que el aviso original ha desaparecido. Verifica el texto de registro en la respuesta y el estado de los detalles tras el montaje. Enfoca el resumen y pulsa Intro para alternarlos."
  starterCode: |
    <script setup>
    import { onMounted, ref } from 'vue'

    const route = useRoute()
    const showDetails = ref(false)
    onMounted(() => {
      showDetails.value = route.hash === '#details'
    })
    </script>

    <template>
      <p>Página: {{ route.fullPath }}</p>
      <details id="details" :open="showDetails">
        <summary>Detalles del evento</summary>
        <p>El registro abre al mediodía.</p>
      </details>
    </template>
  solutionHint: "Compara route.fullPath con route.path en la etiqueta. El servidor recibe la ruta en ambas visitas. El navegador conserva el fragmento que decide si se abren los detalles."
---

# Cómo diagnosticar y corregir errores de hidratación en Vue y Nuxt

Abres un enlace directo al programa de un evento. El título aparece enseguida, la fecha parece correcta y el botón de detalles funciona. Sin embargo, Vue muestra un aviso de hidratación. Llegas a la misma página desde el menú de la aplicación y esta vez la consola permanece en silencio. ¿Qué tenía de particular la primera visita?

La fecha que ves al terminar la carga puede ocultar la pista que necesitas. Quizá el servidor entregó «11 de diciembre» y el navegador calculó «10 de diciembre». También es posible que ambos calcularan el mismo texto y que el navegador lo colocara bajo otro elemento al interpretar el HTML. En el primer caso tienes que seguir un valor hasta la plantilla. El segundo se puede explicar incluso con JavaScript desactivado.

Para seguir esta guía con Vue 3 o Nuxt 4, elige una URL que presente el problema en una visita directa. Busca un elemento que puedas reconocer tanto en la página como en la respuesta HTML. La pregunta que te permitirá elegir la corrección es **en qué momento aparece la primera diferencia en ese elemento**.

## Qué espera encontrar Vue durante la hidratación

En una carga con renderizado en el servidor (SSR), el servidor evalúa la vista y envía HTML. El navegador interpreta ese documento y construye un árbol de nodos. Cuando arranca la aplicación en el cliente, Vue evalúa la vista con sus valores iniciales e intenta reutilizar los nodos que encuentra. Durante la hidratación conecta la interacción, por ejemplo, el controlador que debe responder al pulsar un botón. [Guía de SSR de Vue](https://vuejs.org/guide/scaling-up/ssr.html)

Sigue un elemento `time` durante esa secuencia. En la respuesta puedes leer su etiqueta, el atributo `datetime` y el texto entre las etiquetas. En el DOM puedes comprobar qué padre contiene el elemento. En la plantilla puedes localizar por separado la expresión que produce el atributo y la que produce el texto visible. Así, «la fecha cambia» se convierte en varias preguntas concretas. ¿Cambió el instante? ¿Cambió su representación? ¿Encontró Vue el elemento en el lugar previsto?

Si Vue encuentra nodos incompatibles, puede descartar algunos y montar otros. El coste de la recuperación depende del alcance de la diferencia. Una vez terminada la carga, el panel de elementos puede mostrarte el nodo de reemplazo. Por eso merece la pena conservar tanto la respuesta del documento como el primer aviso, aunque el resultado final parezca correcto. [Hidratación y recuperación en Vue](https://vuejs.org/guide/scaling-up/ssr.html)

Comprueba primero que SSR llegó a entregar la vista. Leer `window.innerWidth` directamente en `setup` puede interrumpir el renderizado en el servidor. Proteger la lectura con `typeof window !== 'undefined'` permite que el servidor continúe. Ahora sigue la condición hasta la plantilla. Si el servidor omite un menú y el navegador lo incluye desde su primer renderizado, Vue seguirá encontrando una estructura distinta. Son dos fallos en momentos diferentes y la respuesta del documento te ayuda a distinguirlos. [Nuxt e hidratación](https://nuxt.com/docs/4.x/guide/best-practices/hydration)

## Del primer aviso al nodo que cambió

1. **Abre la URL directamente en desarrollo.** Conserva los parámetros y el fragmento de la visita que produjo el aviso. Anota también la zona horaria o la preferencia guardada si parecen relevantes. Una navegación interna posterior ya parte de una aplicación montada.
2. **Guarda el primer aviso y el HTML de esa carga.** En el panel de red, abre la respuesta de la petición del documento. Busca un texto distintivo cerca del nodo señalado. Incluye su padre y los hermanos inmediatos. Encontrar las mismas palabras en dos sitios dice poco sobre la posición que ocupan.
3. **Repite la visita con JavaScript desactivado.** Compara la respuesta de *esa misma carga* con el DOM del panel de elementos. El navegador ya ha interpretado las etiquetas y Vue todavía no ha podido modificar los nodos. Emparejar respuesta y DOM por visita importa si los datos cambian entre peticiones.
4. **Sigue el valor que decide la vista.** Una vez comprobados el marcado de origen y la estructura interpretada, vuelve a activar JavaScript. Localiza la expresión que determina el texto, el atributo o la rama señalada. Averigua qué entrada usó SSR y de dónde obtiene el cliente la suya antes del montaje.

### Cuando el navegador cierra un párrafo

Supón que la **respuesta HTML** contiene dentro de `article` el fragmento literal `<p>Registration opens at noon.<div>Room A</div></p>`. Por la posición de las etiquetas, parece que la sala pertenece al párrafo. El analizador HTML cierra el párrafo en cuanto encuentra `<div>`. Al llegar al `</p>` final ya no queda un párrafo abierto y aparece un párrafo vacío. [Anidamiento e hidratación en Vue](https://vuejs.org/guide/scaling-up/ssr.html)

| Qué inspeccionas | Qué encuentras en el caso defectuoso |
| --- | --- |
| Respuesta del documento | `<div>` empieza antes de `</p>` |
| Elementos hijos de `article` en el DOM, en orden | `p` con el texto de registro → `div` con la sala → `p` vacío |

El párrafo con texto y el bloque de la sala **ya son hermanos en el DOM defectuoso**. Verlos uno junto al otro en el panel de elementos es compatible con que el navegador haya corregido el marcado. Si el resumen debe tener dos bloques hermanos, expresa esa relación en la plantilla.

```vue [EventSummary.vue] {3,4}
<template>
  <article>
    <p>Registration opens at noon.</p>
    <div>Room A</div>
  </article>
</template>
```

Repite la comparación en dos pasos. En la respuesta, comprueba que `</p>` precede a `<div>`. Después inspecciona los elementos hijos de `article` con JavaScript desactivado. Debe haber exactamente dos, primero el `p` con el texto de registro y después el `div` con la sala. La combinación del orden de las etiquetas en la respuesta y la secuencia completa del DOM permite descartar esta causa. Si aún aparece un aviso al reactivar JavaScript, ya puedes investigar el valor que alimenta el nodo señalado.

Si el problema solo aparece en producción y usas la distribución `esm-bundler` de Vue 3.4 o posterior, la opción de compilación `__VUE_PROD_HYDRATION_MISMATCH_DETAILS__` permite incluir más detalles. Su valor predeterminado es `false`. Activarla requiere volver a compilar la aplicación y aumenta el tamaño del paquete. Usa el detalle adicional para localizar el elemento y conserva la respuesta de la visita afectada para comprobar qué entregó SSR. [Opciones de compilación de Vue](https://vuejs.org/api/compile-time-flags.html)

## Por qué pueden cambiar tanto un número aleatorio como una fecha fija

### Cuando el valor se genera dos veces

Imagina que una página de Nuxt asigna una mesa al visitante. Si evalúas `Math.random()` en `setup` para elegirla, el servidor puede mostrar la mesa 2 y el cliente intentar hidratar ese texto con la mesa 4. Ambas elecciones son posibles. Incluso pueden coincidir por azar en la siguiente visita, de modo que una recarga sin aviso explica poco sobre la procedencia del número.

Si la mesa debe figurar en el HTML inicial, basta con elegirla una vez para esa carga. En Nuxt, `useState` permite que el cliente recupere la elección que viaja en el payload. La clave identifica el estado compartido. Usa `assigned-table` para la misma asignación en todos los componentes que necesiten consultarla. [Estado inicial e hidratación en Nuxt](https://nuxt.com/docs/4.x/guide/best-practices/hydration)

```vue [TableAssignment.vue] {2}
<script setup>
const tableNumber = useState('assigned-table', () => 1 + Math.floor(Math.random() * 4))
</script>

<template>
  <p>Assigned table: {{ tableNumber }}</p>
</template>
```

La función inicializadora elige un número del 1 al 4. Para comprobarlo, selecciona una sola visita y compara la mesa del documento con el valor que usa el cliente al hidratarlo. Una visita nueva puede recibir otra mesa. En una implementación propia de SSR con Vue también puedes transferir una semilla si necesitas reproducir toda una secuencia de elecciones. Eso exige usar el mismo generador, la misma semilla y el mismo orden de consumo en ambos entornos. Para la etiqueta de una sola mesa, transferir el resultado permite seguir directamente el dato que ve el visitante. [Aleatoriedad en SSR con Vue](https://vuejs.org/guide/scaling-up/ssr.html)

### Cuando cambia la representación del mismo valor

Considera `2026-12-11T00:30:00Z`. En UTC ya es 11 de diciembre. En Bogotá son las 19:30 del día 10. Dos entornos pueden recibir la misma cadena ISO y producir días distintos si cada uno usa su zona local al formatearla. Puedes aislar el problema manteniendo fijo el instante y cambiando únicamente la zona horaria del navegador.

¿Qué hora promete mostrar la página? Si el programa se publica en UTC, una etiqueta que indique esa zona puede bastar. Si el visitante espera su hora local y el servidor desconoce su zona, entrega primero una representación común. El navegador podrá convertir el instante después del montaje. [Zonas horarias e hidratación en Vue](https://vuejs.org/guide/scaling-up/ssr.html)

```vue [EventTime.vue] {5,7-9}
<script setup>
import { onMounted, ref } from 'vue'

const instant = '2026-12-11T00:30:00Z'
const label = ref('2026-12-11 00:30 UTC')

onMounted(() => {
  label.value = new Date(instant).toLocaleString()
})
</script>

<template>
  <time :datetime="instant">{{ label }}</time>
</template>
```

En la respuesta HTML y en el primer renderizado del cliente, el texto esperado es `2026-12-11 00:30 UTC`. Configura el navegador en `America/Bogota` y comprueba que, después del montaje, muestra el 10 de diciembre a las 19:30 en el formato local. Repite con UTC. El orden del mes y del día o el uso de un reloj de doce horas pueden variar según la configuración regional. El atributo `datetime` debe conservar el mismo instante en las dos visitas. [La fase de montaje en Vue](/blog/vue-lifecycle-mounting-phase-beforemount-mounted.es/)

## Cómo rastrear una revisión desde el HTML hasta el payload de Nuxt

Supón que un servicio devuelve un número de revisión que aumenta con cada lectura. La página lo muestra junto al programa. Un `$fetch` directo en un `setup` universal puede consultar el servicio durante SSR y de nuevo en el navegador. Imagina que recibes `41` y después `42`. Para relacionar la segunda consulta con el aviso, necesitas saber **cuándo y dónde usa la plantilla ese `42`**. [Obtención de datos en Nuxt](https://nuxt.com/docs/4.x/getting-started/data-fetching)

Busca primero el `41` visible en la respuesta del documento. Localiza luego la expresión que produce ese texto y comprueba qué revisión recibe durante la hidratación. Si la segunda lectura solo ocurre al pulsar «Actualizar», llega demasiado tarde para explicar una diferencia inicial. Si cambia un campo que la plantilla nunca muestra, todavía queda por identificar la entrada que produjo el aviso. Dos peticiones demuestran trabajo duplicado cuando corresponden a la misma lectura, pero su número por sí solo no explica qué pasó en el nodo.

Para una consulta HTTP inicial, `useFetch` permite reutilizar el resultado del servidor durante la hidratación. En este componente de Nuxt 4, el padre proporciona una `scheduleUrl` de confianza, accesible desde SSR. El servicio debe devolver un objeto con una `revision` numérica.

```vue [ScheduleRevision.vue] {3}
<script setup lang="ts">
const props = defineProps<{ scheduleUrl: string }>()
const { data: schedule, error } = await useFetch<{ revision: number }>(() => props.scheduleUrl)
</script>

<template>
  <p v-if="error">Schedule unavailable.</p>
  <p v-else-if="schedule">Schedule revision: {{ schedule.revision }}</p>
  <p v-else>Waiting for the schedule.</p>
</template>
```

Abre la pestaña **Payload** de Nuxt DevTools y localiza el resultado por su contenido. En una carga correcta, compara la revisión escrita en el HTML, la que contiene el objeto transferido y la que usa la plantilla al hidratar. Los tres valores deberían coincidir aunque el servicio ya devuelva otra revisión en una consulta posterior. Si la petición falla, comprueba la rama `Schedule unavailable.`. Si recibes un objeto sin `revision`, inspecciona la respuesta del servicio. El tipo de TypeScript describe el contrato esperado y el componente necesita que los datos lo cumplan en tiempo de ejecución. [Payload y obtención de datos en Nuxt](https://nuxt.com/docs/4.x/getting-started/data-fetching)

El momento de la lectura también orienta la elección de API. `useFetch` cubre una consulta HTTP que proporciona directamente los datos de la vista inicial. `useAsyncData` permite controlar la función que los obtiene y transferir su resultado. Para una acción posterior, como enviar un formulario, `$fetch` sigue encajando porque el visitante ya está interactuando con la página. [Comparación de `useFetch`, `useAsyncData` y `$fetch` en Nuxt 4](/blog/usefetch-vs-useasyncdata-vs-fetch-nuxt-4.es/)

## Qué hacer cuando la vista depende del navegador

En la página del evento, el título, el horario y la dirección tienen valor desde el primer documento. El mapa interactivo quizá necesite una API del navegador. Antes de aplazar toda la sección, identifica qué información puede entregar el servidor y qué operación necesita esperar al montaje. [Recomendaciones de hidratación de Nuxt](https://nuxt.com/docs/4.x/guide/best-practices/hydration)

| Qué determina la vista | Qué entregar durante SSR | Cómo incorporar el dato |
| --- | --- | --- |
| Preferencia guardada en una cookie | La vista elegida en la petición, o un valor predeterminado compartido | Leer la preferencia con `useCookie` |
| Ancho de una fila de controles | Los mismos controles en un orden lógico | Adaptar su distribución con consultas de medios CSS |
| Biblioteca que modifica el DOM | El contenido legible antes de inicializarla | Importar e inicializar la biblioteca en `onMounted` |
| Herramienta que necesita una API del navegador para existir | Una alternativa útil mientras carga | Delimitar la herramienta con `<ClientOnly>` y proporcionar `#fallback` |

Para una preferencia, prueba tanto la visita con una cookie como la primera visita sin ella. En la primera, sigue el valor enviado en la petición hasta la rama que entrega SSR. En la segunda, comprueba qué valor predeterminado toma cada entorno. Esta última prueba es fácil de pasar por alto si siempre desarrollas con la vista compacta ya guardada. Para una fila de botones que solo cambia de orientación, conserva el marcado y prueba la distribución CSS en los dos anchos. En ambos debería seguir siendo posible encontrar y usar el mismo control.

Si una biblioteca modifica el DOM, averigua cuándo accede por primera vez al navegador. Un módulo puede hacerlo al importarse, antes de que llames a su función de inicialización. Trasladar ambas operaciones a `onMounted` permite entregar primero la dirección del evento y activar después el mapa. Verifica que la dirección se pueda leer en la respuesta antes de revisar la interacción del mapa.

En Nuxt, `<ClientOnly>` excluye su slot predeterminado de la compilación del servidor. El slot `#fallback` aporta el contenido visible hasta el montaje. Si solo el mapa requiere el navegador, limita el componente a ese espacio y revisa la página con JavaScript desactivado. ¿Siguen disponibles el horario y la dirección? Comprueba también la presentación de la alternativa. El CSS usado exclusivamente por el contenido excluido puede quedar fuera de los estilos insertados en el HTML inicial. [Componente `ClientOnly` de Nuxt](https://nuxt.com/docs/4.x/api/components/client-only)

## Cuándo admitir una diferencia prevista con `data-allow-mismatch`

Desde Vue 3.5, `data-allow-mismatch` permite silenciar avisos de diferencias previstas. Antes de aplicarlo, identifica el elemento y los valores aceptables. Por ejemplo, puedes decidir que una etiqueta horaria admita desde la primera carga el formato local de cada entorno. Si la única diferencia aceptada es el texto, `data-allow-mismatch="text"` en el elemento `time` expresa esa decisión sin extender la excepción a toda la agenda. [API de SSR de Vue](https://vuejs.org/api/ssr.html)

Los valores disponibles son `text` para el texto, `children` para los hijos directos, `class` para las clases, `style` para los estilos y `attribute` para los demás atributos. Omitir el valor admite todas las categorías. Elige el alcance que puedas explicar a partir de la diferencia observada.

Define una comprobación independiente del aviso. Para la etiqueta horaria, lee el `datetime` de la respuesta y el día que aparece después del montaje en la zona del visitante. Si hay un control que abre los detalles del evento, actívalo con el teclado y comprueba qué sección se abre. Silenciar un aviso cambia lo que ves en la consola. El contenido y la interacción siguen necesitando sus propias comprobaciones.

## Laboratorio práctico con un enlace que incluye un fragmento

En una página de prueba de Nuxt 4 con SSR y **un único elemento raíz**, coloca `FragmentVisit.vue` como **componente hijo dentro de esa raíz**. El hijo muestra un párrafo y un elemento nativo `details`. Usa un solo `id="details"` en la página. El ejercicio compara dos visitas directas a la misma ruta sin parámetros de consulta. Una incluye `#details` y la otra termina en la ruta.

**Reproduce primero la diferencia.** Copia el componente hijo que aparece a continuación y cambia temporalmente **solo** la interpolación de la etiqueta `Page`, de `{{ route.path }}` a `{{ route.fullPath }}`. El código inicial del laboratorio ya incluye ese cambio. Conserva la lectura de `route.hash` en `onMounted` y la vinculación de `open`. Así puedes comprobar por separado el texto de la etiqueta y el comportamiento de los detalles.

Antes de abrir los enlaces, predice qué dirección recibirá el servidor en cada visita. Haz las dos cargas directas en desarrollo. Para cada una, guarda la petición del documento, la etiqueta de la respuesta HTML, la etiqueta visible y el primer aviso de hidratación si aparece. El navegador conserva `#details` en la barra de direcciones y lo omite en la petición HTTP. Por tanto, el servidor puede entregar el mismo texto en las dos respuestas mientras el cliente incluye el fragmento en `route.fullPath` durante la segunda visita. [Fragmentos y `useRoute` en Nuxt](https://nuxt.com/docs/4.x/api/composables/use-route)

**Restaura `{{ route.path }}` en la etiqueta.** La etiqueta promete mostrar la ruta y `route.path` basta para cumplirlo desde SSR. Abrir la sección enlazada sí depende del fragmento, pero el texto de registro puede viajar en el HTML aunque la sección esté cerrada. Esta es la versión corregida del componente hijo.

```vue [FragmentVisit.vue] {8,13,14}
<script setup>
import { onMounted, ref } from 'vue'

const route = useRoute()
const showDetails = ref(false)
onMounted(() => {
  // Apply the fragment from the initial visit.
  showDetails.value = route.hash === '#details'
})
</script>

<template>
  <p>Page: {{ route.path }}</p>
  <details id="details" :open="showDetails">
    <summary>Event details</summary>
    <p>Registration opens at noon.</p>
  </details>
</template>
```

Repite las dos cargas directas. Para cada una, empieza con la consola limpia, registra cualquier aviso de hidratación y compara la etiqueta visible con la de la respuesta HTML de **esa carga**. El texto debe contener la misma ruta en ambas y el aviso original debe desaparecer también al entrar con `#details`. Esta comprobación detecta una corrección parcial que abra los detalles correctamente pero siga mostrando `route.fullPath`.

| Visita directa | Qué buscar en la respuesta HTML | Qué comprobar después del montaje |
| --- | --- | --- |
| Sin fragmento | La ruta y la frase de registro dentro de `details` | La etiqueta conserva la ruta. La sección está cerrada. Enfocar `summary` y pulsar Intro la abre. |
| Con `#details` | La misma ruta y la misma frase de registro | La etiqueta conserva la ruta. La sección está abierta. Enfocar `summary` y pulsar Intro la cierra. |

El ejercicio cubre el fragmento de llegada. Si la página también debe reaccionar cuando cambia el fragmento durante la navegación interna, prueba ese comportamiento por separado. El callback de montaje lee el fragmento de la visita inicial.

## Qué evidencia conservar al cerrar el diagnóstico

Guarda la URL y la condición desencadenante, el primer aviso, el nodo señalado y la primera diferencia que pudiste explicar. Para un problema de anidamiento, conserva las etiquetas de la respuesta y la secuencia completa de hijos en el DOM. Para un dato transferido por Nuxt, conserva la revisión del HTML y la del payload de la misma carga. Añade qué leyó el visitante después del montaje y qué ocurrió al activar el control.

En el laboratorio, la petición del documento explica por qué SSR puede entregar una ruta común. El fragmento que conserva el navegador explica por qué solo una de las dos visitas debe abrir los detalles. ¿Qué observaciones equivalentes de tu página demuestran dónde apareció la diferencia y que la corrección conserva tanto el contenido inicial como la interacción?
