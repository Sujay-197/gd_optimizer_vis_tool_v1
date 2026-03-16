import type { OptimizerDef } from './types';

export const sgd: OptimizerDef = {
  id: 'sgd',
  name: 'SGD',
  color: '#E85D24',
  defaultHyperparams: { lr: 0.01, momentum: 0.0 },
  createState: () => ({ vx: 0, vy: 0 }),
  step: (x, y, gradFn, hp, st) => {
    const [gx, gy] = gradFn(x, y);
    const mu = hp.momentum ?? 0;
    st.vx = mu * st.vx + gx;
    st.vy = mu * st.vy + gy;
    return {
      x: x - hp.lr * st.vx,
      y: y - hp.lr * st.vy,
    };
  },
};
