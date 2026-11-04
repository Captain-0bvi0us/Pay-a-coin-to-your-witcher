import { Device } from '../Device';

import style from './GameOverScreen.module.less';

type GameOverScreenProps = {
  score: number;
  onRestart: () => void;
  onMenu: () => void;
};

export const GameOverScreen = ({ score, onRestart, onMenu }: GameOverScreenProps) => {
  return (
    <Device>
      <section className={style.panel}>
        <h1 className={style.title}>Охота окончена</h1>
        <p className={style.score}>Итоговый счёт: {score}</p>
        <div className={style.actions}>
          <button className={style.again} type="button" onClick={onRestart}>
            Ещё раз
          </button>
          <button className={style.menu} type="button" onClick={onMenu}>
            В меню
          </button>
        </div>
      </section>
    </Device>
  );
};
