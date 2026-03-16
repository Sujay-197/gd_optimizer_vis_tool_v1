// Typed event bus for reactive updates

type Listener<T = void> = (data: T) => void;

export class EventBus {
  private listeners = new Map<string, Set<Listener<any>>>();

  on<T = void>(event: string, listener: Listener<T>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(listener);
    return () => this.listeners.get(event)?.delete(listener);
  }

  emit<T = void>(event: string, data?: T): void {
    this.listeners.get(event)?.forEach(fn => fn(data));
  }

  off(event: string): void {
    this.listeners.delete(event);
  }
}

export const bus = new EventBus();

// Event name constants
export const Events = {
  SURFACE_CHANGE: 'surface:change',
  VIEW_CHANGE: 'view:change',
  OVERLAY_CHANGE: 'overlay:change',
  GRADIENT_MODE_CHANGE: 'gradient:mode',
  START_POINT_SET: 'point:start',
  SLICE_POINT_SET: 'point:slice',
  RACE_START: 'race:start',
  RACE_STEP: 'race:step',
  RACE_END: 'race:end',
  PERTURB_START: 'perturb:start',
  PERTURB_END: 'perturb:end',
  RESET: 'reset',
  HYPERPARAM_CHANGE: 'hyperparam:change',
  RENDER: 'render',
  MOUSEMOVE: 'canvas:mousemove',
} as const;
