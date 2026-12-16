import { createElement, lazy, useState, type ComponentType } from 'react';

const waiting: (() => void)[] = [];
let preloading = false;

/** Downloads every lazy component that is not here yet, so that later pages and dialogs open at once. */
export function preloadLazyComponents() {
  preloading = true;
  waiting.splice(0).forEach(whenIdle);
}

/** A component in its own file, downloaded when it is first needed or by `preloadLazyComponents`. */
export function lazyComponent<P extends object>(load: () => Promise<ComponentType<P>>) {
  let loaded: ComponentType<P> | undefined;
  const Lazy = lazy(async () => {
    loaded = await load();
    return { default: loaded };
  });

  function LazyComponent(props: P) {
    // Once the file is here nothing has to suspend, which would show the placeholder for a moment.
    const [Component] = useState(() => loaded ?? Lazy);
    return createElement(Component as ComponentType<P>, props);
  }

  const preload = () => {
    load().then(
      (component) => (loaded = component),
      // Reported when the component is needed, not while preparing it.
      () => {},
    );
  };
  // A component declared inside another lazy file appears only once that file has arrived.
  if (preloading) whenIdle(preload);
  else waiting.push(preload);
  return Object.assign(LazyComponent, { preload });
}

function whenIdle(task: () => void) {
  // Safari has no requestIdleCallback.
  if ('requestIdleCallback' in window) requestIdleCallback(task, { timeout: 3000 });
  else setTimeout(task, 300);
}
