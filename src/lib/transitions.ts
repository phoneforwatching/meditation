// Shared-element transitions. The crossfade() pair must be a module-level
// singleton so that the "send" on the origin route and the "receive" on the
// destination route refer to the same transition store — importing this module
// from both routes guarantees that.
//
// Usage:
//   import { sessionTransitionSend as send } from "$lib/transitions";
//   <!-- list route: -->
//   <span use:send={{ key: `item-${id}` }}>...</span>
//   <!-- detail route: -->
//   <div use:receive={{ key: `item-${id}` }}>...</div>
import { crossfade } from "svelte/transition";
import type { Action } from "svelte/action";

// A single crossfade pair used app-wide for list→detail element morphs.
// Calm easing + a slightly slower duration keeps the morph meditative.
// The cast to `Action` works around a long-standing Svelte typings quirk
// where crossfade's documented `() => TransitionConfig` return shape isn't
// directly assignable to the `use:` action type. Behavior is unchanged.
export const [sessionTransitionSend, sessionTransitionReceive] = crossfade({
  duration: 320,
  fallback: () => ({ duration: 280 }),
}) as unknown as [
  Action<
    Element,
    { key: unknown },
    { send: (node: Element, params: { key: unknown }) => void }
  >,
  Action<
    Element,
    { key: unknown },
    { receive: (node: Element, params: { key: unknown }) => void }
  >,
];
