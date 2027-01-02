<!--
  generic for each container whose IDs can be mutated
  also includes drag and drop support for items
-->
<script lang="ts">
  import { flip } from 'svelte/animate';
  import { dndzone } from 'svelte-dnd-action';
  import { v4 as uuid } from 'uuid';
  import { createEventDispatcher } from 'svelte';
  import type { DndEvent } from 'svelte-dnd-action';
  import type { SvelteComponent } from 'svelte';
  import type { MutableForEachContainerItemInternal } from '#lib/types';

  // eslint-disable-next-line @typescript-eslint/no-deprecated
  const dispatch = createEventDispatcher();

  // data props
  export let items: unknown[];
  // TODO: re-type once the consumers (CourseItem, FlowListItem) migrate to
  // Svelte 5 callback props. `SvelteComponent` is deprecated as of svelte
  // 5.62 in favor of `Component`, but `Component` enforces invariant prop
  // checking, which rejects the narrower item types the call sites pass
  // (CourseItemData, FlowListItemData) and breaks `on:itemEvent` event-name
  // inference on <svelte:component> below.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  export let component: typeof SvelteComponent<{ item: unknown }>;

  // customization props
  export let containerClass = '';
  export let containerStyle = '';
  export let itemClass = '';
  export let itemStyle = '';

  // drag and drop props
  export let dndType = '';
  export let dropFromOthersDisabled = false;
  export let flipDurationMs = 200;

  // create 'internal items' so that we can freely mutate the IDs in the itemsData objects
  let internalItemsData: MutableForEachContainerItemInternal[] = [];
  $: internalItemsData = createInternalItemsWrapper(items);

  // wrapper to hide from reactivity
  function createInternalItemsWrapper(
    inputItemsData: unknown[]
  ): MutableForEachContainerItemInternal[] {
    const outputInternalItemsData: MutableForEachContainerItemInternal[] = [];

    for (let idx = 0; idx < inputItemsData.length; idx += 1) {
      outputInternalItemsData.push({
        id: internalItemsData[idx]?.id || uuid(),
        item: inputItemsData[idx]
      });
    }

    return outputInternalItemsData;
  }

  // re-dispatch the inner component's itemEvent instead of forwarding it with
  // a bare `on:itemEvent` on <svelte:component>: svelte2tsx (0.7.68) generates
  // unparseable TS for bare event forwarding on svelte:component (it leaks the
  // `svelte:component` internal name into the generated code), which breaks the
  // TS 7.1 content mapper. Listeners receive the same event detail either way.
  function forwardItemEvent(event: CustomEvent) {
    dispatch('itemEvent', event.detail);
  }

  // handle dragging updates
  function handleConsider(e: CustomEvent<DndEvent<MutableForEachContainerItemInternal>>) {
    internalItemsData = e.detail.items;
  }
  function handleFinalize(e: CustomEvent<DndEvent<MutableForEachContainerItemInternal>>) {
    internalItemsData = e.detail.items;

    // only emit the data items, not the internal ones
    const emitItemsData = e.detail.items.map((internalItem) => internalItem.item);
    dispatch('itemsReorder', emitItemsData);
  }
</script>

{#if dndType !== ''}
  <div class="mutableForEachContainer">
    <section
      use:dndzone={{
        items: internalItemsData,
        dropTargetStyle: {},
        type: dndType,
        dropFromOthersDisabled,
        flipDurationMs
      }}
      on:consider={handleConsider}
      on:finalize={handleFinalize}
      class={containerClass}
      style={containerStyle}
    >
      {#each internalItemsData as internalItem (internalItem.id)}
        <div animate:flip={{ duration: flipDurationMs }} class={itemClass} style={itemStyle}>
          <svelte:component
            this={component}
            item={internalItem.item}
            on:itemEvent={forwardItemEvent}
          />
        </div>
      {/each}
    </section>
    <slot />
  </div>
{:else}
  <div class="mutableForEachContainer">
    <section class={containerClass} style={containerStyle}>
      {#each internalItemsData as internalItem (internalItem.id)}
        <div class={itemClass} style={itemStyle}>
          <svelte:component
            this={component}
            item={internalItem.item}
            on:itemEvent={forwardItemEvent}
          />
        </div>
      {/each}
    </section>
    <slot />
  </div>
{/if}

<style>
  /* need both containers to have full height 
    so courses can be dragged into an empty term
    (or else dndzone section is 0px tall with empty term)
  */
  div.mutableForEachContainer,
  div.mutableForEachContainer section {
    /* allow scrolling */
    overflow: auto;
    height: 100%;
  }
</style>
