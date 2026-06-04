import { useState } from 'react';
import type { Translation } from '../lib/i18n';

type FootballEggProps = {
  t: Translation;
};

export function FootballEgg({ t }: FootballEggProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [factIndex, setFactIndex] = useState(0);

  function nextFact() {
    setFactIndex((current) => (current + 1) % t.funFacts.length);
  }

  return (
    <>
      <button
        aria-label={t.eggButtonLabel}
        className="football-egg"
        onClick={() => setIsOpen(true)}
        type="button"
      >
        ⚽
      </button>

      {isOpen && (
        <div className="egg-backdrop" role="presentation">
          <section aria-modal="true" className="egg-modal" role="dialog">
            <span className="egg-sticker">⚽✨</span>
            <h2>{t.eggTitle}</h2>
            <p>{t.funFacts[factIndex]}</p>
            <div className="egg-actions">
              <button className="primary-button" onClick={nextFact} type="button">
                {t.eggNew}
              </button>
              <button className="secondary-button" onClick={() => setIsOpen(false)} type="button">
                {t.eggClose}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
