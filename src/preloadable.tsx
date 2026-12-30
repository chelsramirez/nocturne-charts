import { lazy, useRef, type ComponentType } from "react";

// Dynamic view that renders synchronously when its module was loaded before mounting.
export function preloadable<P extends object>(loader: () => Promise<{ default: ComponentType<P> }>) {
  let Loaded: ComponentType<P> | null = null;
  let pending: Promise<{ default: ComponentType<P> }> | null = null;
  const preload = () => {
    if (!pending) {
      pending = loader().then((module) => {
        Loaded = module.default;
        return module;
      });
    }
    return pending;
  };
  const Lazy = lazy(preload);
  function PreloadableView(props: P) {
    const chosen = useRef<ComponentType<P> | null>(null);
    if (!chosen.current) chosen.current = Loaded || Lazy;
    const View = chosen.current;
    return <View {...props} />;
  }
  return Object.assign(PreloadableView, { preload });
}
