import type { ReactNode } from 'react';

import style from './Device.module.less';

type DeviceProps = {
  children: ReactNode;
};

export const Device = ({ children }: DeviceProps) => {
  return (
    <section className={style.device}>
      <p className={style.brand}>Электроника</p>
      <div className={style.screen}>{children}</div>
    </section>
  );
};
