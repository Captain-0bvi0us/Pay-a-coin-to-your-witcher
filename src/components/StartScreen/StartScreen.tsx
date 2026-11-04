import geraltHighUrl from '../../assets/images/geralt-high.png';
import { laneSetups } from '../../game/config';
import { Device } from '../Device';

import style from './StartScreen.module.less';

type StartScreenProps = {
  onStart: () => void;
};

export const StartScreen = ({ onStart }: StartScreenProps) => {
  return (
    <Device>
      <section className={style.panel}>
        <img className={style.hero} src={geraltHighUrl} alt="" />
        <h1 className={style.title}>
          Ведьмаку
          <br />
          заплатите
        </h1>
        <div className={style.text}>
          <p>Четыре мешка сыплют монеты по жёлобам. Встань у того, куда катится червонец, и поймай его корзиной.</p>
          <p>
            С тобой три эликсира. Каждая упавшая монета забирает один. Береги их: когда склянки опустеют, охота
            окончена.
          </p>
        </div>
        <ul className={style.keys}>
          {laneSetups.map((setup) => (
            <li key={setup.lane}>
              <span className={style.key}>{setup.label}</span>
              {setup.title}
            </li>
          ))}
        </ul>
        <button className={style.play} type="button" onClick={onStart}>
          Играть
        </button>
      </section>
    </Device>
  );
};
