import type { OptimizerDef } from './types';

export const rmsprop: OptimizerDef = {
  id: 'rmsprop',
  name: 'RMSprop',
  color: '#378ADD',
  defaultHyperparams: { lr: 0.01, rho: 0.9, eps: 1e-8 },
  createState: () => ({ vx: 0, vy: 0 }),
  step: (x, y, gradFn, hp, st) => {
    const [gx, gy] = gradFn(x, y);
    const { rho, eps } = hp;

    st.vx = rho * st.vx + (1 - rho) * gx * gx;
    st.vy = rho * st.vy + (1 - rho) * gy * gy;

    return {
      x: x - hp.lr * gx / (Math.sqrt(st.vx) + eps),
      y: y - hp.lr * gy / (Math.sqrt(st.vy) + eps),
    };
  },
};
