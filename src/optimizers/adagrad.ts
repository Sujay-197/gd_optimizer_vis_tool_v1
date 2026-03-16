import type { OptimizerDef } from './types';

export const adagrad: OptimizerDef = {
  id: 'adagrad',
  name: 'Adagrad',
  color: '#D4537E',
  defaultHyperparams: { lr: 0.01, eps: 1e-8 },
  createState: () => ({ gx_acc: 0, gy_acc: 0 }),
  step: (x, y, gradFn, hp, st) => {
    const [gx, gy] = gradFn(x, y);
    const { eps } = hp;

    st.gx_acc += gx * gx;
    st.gy_acc += gy * gy;

    return {
      x: x - hp.lr * gx / (Math.sqrt(st.gx_acc) + eps),
      y: y - hp.lr * gy / (Math.sqrt(st.gy_acc) + eps),
    };
  },
};
