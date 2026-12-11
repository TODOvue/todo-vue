---
title: "How to diagnose and fix hydration mismatches in Vue and Nuxt"
description: "Find the first difference between the server’s HTML, the browser’s DOM, and the view Vue expects. Verify the fix with the same direct page load that triggered the warning."
date: "2026-12-10T22:25:44.931Z"
updatedAt: "2026-12-10T22:25:44.931Z"
draft: false
locale: en
author: TODOvue
tags:
  - tag: SSR
    color: "#0E9AA7"
  - tag: Debugging
    color: "#C44569"
  - tag: Guides
    color: "#42B983"
cover: "https://res.cloudinary.com/denj4fg7f/image/upload/v1796946967/vue-nuxt-hydration-mismatches_ytysxm.png"
coverAlt: "Comparison of the server HTML, the browser DOM, and the structure Vue expects when hydrating the page"
coverCaption: "Three views of the same element during the initial page load."
keywords:
  - hydration mismatches in Vue and Nuxt
  - Vue 3 hydration
  - debugging SSR in Nuxt 4
  - Nuxt payload
  - useFetch during hydration
schemaOrg:
  - type: BlogPosting
    headline: "How to diagnose and fix hydration mismatches in Vue and Nuxt"
    author:
      type: Person
      name: TODOvue
    datePublished: "2026-12-10T22:25:44.931Z"
lab:
  title: "Diagnose a direct page load with a fragment"
  goal: "Explain why the path label changes and fix it while preserving the initial text and the behavior of the details control."
  tasks:
    - "Use the starter as a child component inside the single root of a Nuxt 4 SSR page. Only one element on the page should have the ID details."
    - "Open the same path directly without query parameters, first without a fragment and then with #details. For each visit, save the document request, the label in the response, the visible label, and the first warning if one appears."
    - "Change only the label interpolation to display the path. Keep the fragment check after mount and repeat both loads."
    - "For each visit, check that the label matches that load’s HTML and that the original warning is gone. Check the registration text in the response and the state of the details after mount. Focus the summary and press Enter to toggle it."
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
      <p>Page: {{ route.fullPath }}</p>
      <details id="details" :open="showDetails">
        <summary>Event details</summary>
        <p>Registration opens at noon.</p>
      </details>
    </template>
  solutionHint: "Compare route.fullPath with route.path in the label. The server receives the path on both visits. The browser retains the fragment that determines whether the details open."
---

# How to diagnose and fix hydration mismatches in Vue and Nuxt

You open a direct link to an event schedule. The heading appears right away, the date looks right, and the details control works. Yet Vue reports a hydration warning. You reach the same page through the app’s menu and the console stays quiet. What was different about the first visit?

The date you see when the page settles can hide the clue you need. Perhaps the server sent “December 11” and the browser calculated “December 10.” Or both environments may have calculated the same text and the browser placed it under a different element when parsing the HTML. In the first case, you need to trace a value into the template. You can explain the second even with JavaScript disabled.

To follow along in Vue 3 or Nuxt 4, choose a URL that triggers the issue on a direct visit. Pick an element you can identify in both the page and the HTML response. The question that will help you choose a fix is **when the first difference appears in that element**.

## What Vue expects to find during hydration

On a server-rendered page load, the server evaluates the view and sends HTML. The browser parses the document and builds a tree of nodes. When the application starts on the client, Vue evaluates the view with its initial values and tries to reuse the nodes it finds. During hydration it attaches the behavior that makes the page interactive, such as the handler that responds when someone presses a button. [Vue’s guide to server-side rendering](https://vuejs.org/guide/scaling-up/ssr.html)

Follow a `time` element through that sequence. In the response you can read its tag, its `datetime` attribute, and the text between the tags. In the DOM you can check which parent contains it. In the template you can locate the expression that produces the attribute separately from the one that produces the visible text. “The date changes” becomes a set of testable questions. Did the instant change? Did its representation change? Did Vue find the element in the position it expected?

If Vue encounters incompatible nodes, it may discard some of them and mount replacements. The cost of recovery depends on the extent of the difference. Once the page settles, the Elements panel may be showing you the replacement node. That makes the document response and the first warning worth keeping even when the final result looks right. [Hydration and recovery in Vue](https://vuejs.org/guide/scaling-up/ssr.html)

First establish that SSR delivered the view. Reading `window.innerWidth` directly in `setup` can interrupt rendering on the server. Guarding the read with `typeof window !== 'undefined'` lets the server continue. Now follow the condition into the template. If the server omits a menu and the browser includes it on its first render, Vue will still encounter a different structure. Those failures occur at different points, and the document response helps you tell them apart. [Nuxt and hydration](https://nuxt.com/docs/4.x/guide/best-practices/hydration)

## From the first warning to the node that changed

1. **Open the URL directly in development.** Keep the query parameters and fragment from the visit that triggered the warning. Record the time zone or saved preference if either seems relevant. A later in-app navigation starts with an application that has already mounted.
2. **Save the first warning and that load’s HTML.** In the Network panel, open the response for the document request. Look for distinctive text near the reported node. Include its parent and immediate siblings. Finding the same words in two places tells you little about their position in the tree.
3. **Repeat the visit with JavaScript disabled.** Compare the response from *that load* with the DOM in the Elements panel. The browser has parsed the tags, and Vue hasn’t had a chance to modify the nodes. Pairing the response and DOM by visit matters when data changes between requests.
4. **Trace the value that determines the view.** Once you have checked the source markup and parsed structure, re-enable JavaScript. Find the expression behind the reported text, attribute, or conditional branch. Determine which input SSR used and where the client gets its input before mount.

### When the browser closes a paragraph

Suppose the **HTML response** contains the literal fragment `<p>Registration opens at noon.<div>Room A</div></p>` inside `article`. The order of the tags suggests that the room belongs inside the paragraph. The HTML parser closes the paragraph as soon as it encounters `<div>`. By the time it reaches the final `</p>`, there is no open paragraph to close, and an empty paragraph appears. [HTML nesting and hydration in Vue](https://vuejs.org/guide/scaling-up/ssr.html)

| What you inspect | What you find in the broken case |
| --- | --- |
| Document response | The `<div>` starts before `</p>` |
| Element children of `article` in the DOM, in order | `p` with the registration text → `div` with the room → empty `p` |

The paragraph containing text and the room block **are already siblings in the broken DOM**. Seeing them side by side in the Elements panel is consistent with the browser having repaired the markup. If the summary is meant to have two sibling blocks, express that relationship in the template.

```vue [EventSummary.vue] {3,4}
<template>
  <article>
    <p>Registration opens at noon.</p>
    <div>Room A</div>
  </article>
</template>
```

Repeat the comparison in two steps. In the response, verify that `</p>` precedes `<div>`. Then inspect the element children of `article` with JavaScript disabled. There should be exactly two, first the `p` with the registration text and then the `div` with the room. The tag order in the response and the complete child sequence in the DOM together let you rule out this cause. If a warning persists with JavaScript enabled, you can now investigate the value feeding the reported node.

For a production-only issue, Vue 3.4 and later can include additional details through `__VUE_PROD_HYDRATION_MISMATCH_DETAILS__` when you use Vue’s `esm-bundler` build. This compile-time flag defaults to `false`. Enabling it requires rebuilding the application and adds code to the bundle. Use the extra detail to locate the element, and keep the response from the affected visit to check what SSR delivered. [Vue compile-time flags](https://vuejs.org/api/compile-time-flags.html)

## Why a random number and a fixed date can both change

### When the value is generated twice

Imagine a Nuxt page that assigns a table to a visitor. If you evaluate `Math.random()` in `setup` to choose it, the server might display table 2 and the client might try to hydrate that text with table 4. Either choice is possible. They might even agree by chance on the next visit, so one quiet reload tells you little about where the number came from.

If the table belongs in the initial HTML, you only need to choose it once for that load. Nuxt’s `useState` lets the client retrieve the choice transferred in the payload. The key identifies shared state. Use `assigned-table` for the same assignment across components that need to read it. [Initial state and hydration in Nuxt](https://nuxt.com/docs/4.x/guide/best-practices/hydration)

```vue [TableAssignment.vue] {2}
<script setup>
const tableNumber = useState('assigned-table', () => 1 + Math.floor(Math.random() * 4))
</script>

<template>
  <p>Assigned table: {{ tableNumber }}</p>
</template>
```

The initializer picks a number from 1 through 4. To check it, select a single visit and compare the table in the document with the value the client uses to hydrate it. A fresh visit can receive a different table. In custom Vue SSR, you can also transfer a seed if you need to reproduce a whole sequence of choices. That requires the same generator, the same seed, and the same order of consumption in both environments. For a single table label, transferring the result gives you a direct way to trace the value the visitor sees. [Randomness in Vue SSR](https://vuejs.org/guide/scaling-up/ssr.html)

### When the same value has two representations

Consider `2026-12-11T00:30:00Z`. In UTC it is already December 11. In Bogotá it is 7:30 p.m. on December 10. Two environments can receive the same ISO string and produce different calendar dates if each formats it in its local time zone. You can isolate the problem by keeping the instant fixed and changing only the browser’s time zone.

Which time does the page promise to show? If the schedule is published in UTC, a label that names that zone may be enough. If visitors expect their local time and the server doesn’t know their zone, deliver a shared representation first. The browser can convert the instant after mount. [Time zones and hydration in Vue](https://vuejs.org/guide/scaling-up/ssr.html)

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

In the HTML response and on the first client render, the expected text is `2026-12-11 00:30 UTC`. Set the browser’s zone to `America/Bogota` and check that after mount it displays December 10 at 7:30 p.m. in the browser’s format. Repeat with UTC. Month and day order or the use of a twelve-hour clock can vary with locale settings. The `datetime` attribute should retain the same instant across both visits. [Vue’s mounting phase](/blog/vue-lifecycle-mounting-phase-beforemount-mounted.en/)

## How to trace a revision from the HTML into the Nuxt payload

Suppose a service returns a revision number that increases with every read. The page displays it beside the schedule. A direct `$fetch` in universal `setup` can request the data during SSR and again in the browser. Imagine you receive `41` and then `42`. To connect the second request to the warning, you need to know **when and where the template uses that `42`**. [Data fetching in Nuxt](https://nuxt.com/docs/4.x/getting-started/data-fetching)

First find the visible `41` in the document response. Then locate the expression that produces that text and check which revision it receives during hydration. If the second read only happens when someone presses Refresh, it arrives too late to explain an initial difference. If it changes a field the template never displays, you still need to identify the input behind the warning. Two requests establish duplicate work when they perform the same read, but the count alone leaves the change at the node unexplained.

For an initial HTTP request, `useFetch` lets the browser reuse the server’s result during hydration. In this Nuxt 4 component, the parent supplies a trusted `scheduleUrl` that SSR can reach. The service must return an object with a numeric `revision`.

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

Open the **Payload** tab in Nuxt DevTools and locate the result by its contents. For a successful load, compare the revision written into the HTML, the revision in the transferred object, and the revision the template uses during hydration. All three should agree even if a later request would already return a new revision. If the request fails, check the `Schedule unavailable.` branch. If you get an object without `revision`, inspect the service response. The TypeScript type describes the expected contract, and the component relies on the data meeting it at runtime. [Nuxt payloads and data fetching](https://nuxt.com/docs/4.x/getting-started/data-fetching)

The timing of the read also helps you choose an API. `useFetch` covers an HTTP request that directly supplies the initial view’s data. `useAsyncData` gives you control over the loading function and can transfer its result. For a later action such as submitting a form, `$fetch` still fits because the visitor is already interacting with the page. [Comparing `useFetch`, `useAsyncData`, and `$fetch` in Nuxt 4](/blog/usefetch-vs-useasyncdata-vs-fetch-nuxt-4.en/)

## What to do when the view depends on the browser

On the event page, the title, schedule, and address are useful in the initial document. The interactive map may require a browser API. Before deferring the entire section, identify what information the server can deliver and which operation needs to wait until mount. [Nuxt hydration guidance](https://nuxt.com/docs/4.x/guide/best-practices/hydration)

| What drives the view | What to deliver during SSR | How to use the input |
| --- | --- | --- |
| Preference saved in a cookie | The view selected by the request, or a shared default | Read the preference with `useCookie` |
| Width of a row of controls | The same controls in a logical order | Adapt their layout with CSS media queries |
| Library that modifies the DOM | Content that is readable before initialization | Import and initialize the library in `onMounted` |
| Tool that requires a browser API to exist | A useful alternative while it loads | Wrap the tool in `<ClientOnly>` and provide `#fallback` |

For a preference, test both a visit with a cookie and a first visit without one. On the first, trace the value sent in the request into the branch SSR delivers. On the second, check which default each environment selects. That second case is easy to miss when you always develop with compact view already saved. For a row of buttons that only changes orientation, keep the markup stable and test the CSS layout at both widths. Visitors should still be able to find and use the same control at either size.

For a library that modifies the DOM, find out when it first accesses the browser. A module can do that during import, before you call its initialization function. Moving both operations into `onMounted` lets the server deliver the event address first and the browser activate the map afterward. Verify that the address is readable in the response before checking the map interaction.

In Nuxt, `<ClientOnly>` excludes its default slot from the server build. The `#fallback` slot provides the content visible until mount. If only the map needs the browser, limit the component to that space and inspect the page with JavaScript disabled. Are the schedule and address still available? Check how the fallback looks as well. CSS used exclusively by the excluded content may be absent from the styles inlined in the initial HTML. [Nuxt’s `ClientOnly` component](https://nuxt.com/docs/4.x/api/components/client-only)

## When to allow an expected difference with `data-allow-mismatch`

Since Vue 3.5, `data-allow-mismatch` can suppress warnings for expected differences. Before applying it, identify the element and the acceptable values. For instance, you might decide a time label can use each environment’s local format from the first render. If text is the only accepted difference, `data-allow-mismatch="text"` on the `time` element expresses that decision without extending the exception to the entire schedule. [Vue server-side rendering API](https://vuejs.org/api/ssr.html)

The available values are `text` for text, `children` for direct children, `class` for classes, `style` for styles, and `attribute` for other attributes. Omitting the value allows every category. Choose the scope you can explain from the difference you observed.

Define a check that works independently of the warning. For the time label, read the `datetime` in the response and the day displayed after mount in the visitor’s zone. If there’s a control that opens the event details, activate it with the keyboard and check which section opens. Suppressing a warning changes what you see in the console. Content and interaction still need checks of their own.

## Hands-on lab with a direct link that includes a fragment

Use a Nuxt 4 SSR test page with **a single root element**, and render `FragmentVisit.vue` as **a child component inside that root**. The child displays a paragraph and a native `details` element. Use only one `id="details"` on the page. The exercise compares two direct visits to the same path without query parameters. One includes `#details` and the other ends at the path.

**Reproduce the difference first.** Copy the child component below and temporarily change **only** the `Page` interpolation from `{{ route.path }}` to `{{ route.fullPath }}`. The lab starter already includes that change. Keep the `route.hash` check in `onMounted` and the `open` binding in place. This lets you check the label text independently of the details control.

Before opening the links, predict which address the server will receive on each visit. Make both direct visits in development. For each one, save the document request, the label in the HTML response, the visible label, and the first hydration warning if one appears. The browser retains `#details` in the address bar and omits it from the HTTP request. The server can therefore deliver the same text in both responses while the client includes the fragment in `route.fullPath` on the second visit. [Fragments and Nuxt’s `useRoute`](https://nuxt.com/docs/4.x/api/composables/use-route)

**Restore `{{ route.path }}` in the label.** The label promises to show the path, and `route.path` supplies it during SSR. Opening the linked section does depend on the fragment, but the registration text can travel in the HTML even when the section is closed. This is the corrected child component.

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

Repeat both direct loads. For each one, start with a clear console, record any hydration warning, and compare the visible label with the label in **that load’s** HTML response. Both should show the same path, and the original warning should disappear on the `#details` visit as well. This check catches a partial fix that opens the details correctly but still displays `route.fullPath`.

| Direct visit | What to look for in the HTML response | What to check after mount |
| --- | --- | --- |
| Without a fragment | The path and the registration sentence inside `details` | The label retains the path. The section is closed. Focusing `summary` and pressing Enter opens it. |
| With `#details` | The same path and registration sentence | The label retains the path. The section is open. Focusing `summary` and pressing Enter closes it. |

The exercise covers the fragment on arrival. If the page also needs to respond when the fragment changes during in-app navigation, test that behavior separately. The mounted callback reads the fragment from the initial visit.

## What to keep when you close the diagnosis

Keep the URL and triggering condition, the first warning, the reported node, and the earliest difference you could explain. For a nesting issue, save the response tags and the complete child sequence in the DOM. For data transferred by Nuxt, keep the revision in the HTML and the revision in the payload from the same load. Add what the visitor could read after mount and what happened when you activated the control.

In the lab, the document request explains why SSR can deliver a shared path. The fragment retained by the browser explains why only one of the two visits should open the details. Which equivalent observations from your page show where the difference arose and that the fix preserves both the initial content and the interaction?
