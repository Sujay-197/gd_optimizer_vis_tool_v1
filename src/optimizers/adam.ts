import type { OptimizerDef } from './types';

export const adam: OptimizerDef = {
  id: 'adam',
  name: 'Adam',
  color: '#1D9E75',
  defaultHyperparams: { lr: 0.01, beta1: 0.9, beta2: 0.999, eps: 1e-8 },
  createState: () => ({ mx: 0, my: 0, vx: 0, vy: 0 }),
  step: (x, y, gradFn, hp, st, stepNum) => {
    const [gx, gy] = gradFn(x, y);
    const t = stepNum + 1;
    const { beta1, beta2, eps } = hp;

    st.mx = beta1 * st.mx + (1 - beta1) * gx;
    st.my = beta1 * st.my + (1 - beta1) * gy;
    st.vx = beta2 * st.vx + (1 - beta2) * gx * gx;
    st.vy = beta2 * st.vy + (1 - beta2) * gy * gy;

    const mxHat = st.mx / (1 - Math.pow(beta1, t));
    const myHat = st.my / (1 - Math.pow(beta1, t));
    const vxHat = st.vx / (1 - Math.pow(beta2, t));
    const vyHat = st.vy / (1 - Math.pow(beta2, t));

    return {
      x: x - hp.lr * mxHat / (Math.sqrt(vxHat) + eps),
      y: y - hp.lr * myHat / (Math.sqrt(vyHat) + eps),
    };
  },
};
