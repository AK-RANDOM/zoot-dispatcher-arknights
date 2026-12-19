import { dailyChallengeMapUrl } from './dailyChallengeMaps'
import { dailyChallengeBossUrl } from './dailyChallengeBosses'
import { dailyStoryLine } from './dailyStoryLines'
import type { dailyChallenges } from './dailyChallenges'
import './DailyChallengeFeature.css'

export default function DailyChallengeStage({
  challenge,
}: {
  challenge: (typeof dailyChallenges)[number]
}): React.JSX.Element {
  const storyLine = dailyStoryLine(challenge.eventTitle)
  return (
    <section className="daily-challenge-stage" aria-label="Selected stage">
      <img
        className="daily-challenge-map"
        src={dailyChallengeMapUrl(challenge.map)}
        alt={challenge.stage + ' map layout'}
      />
      <div className="daily-challenge-stage-info">
        <div className="daily-challenge-stage-title">
          <h3>
            {challenge.stage} - {challenge.name}
          </h3>
          {(challenge.mode === 'Challenge' || challenge.mode === 'Adverse') && (
            <span className="daily-challenge-mode-pill">{challenge.mode}</span>
          )}
        </div>
        <p className="daily-challenge-stage-subtitle">
          {storyLine && (
            <img
              className="daily-challenge-story-icon"
              src={storyLine.icon}
              alt=""
              aria-hidden="true"
            />
          )}
          <span>
            {storyLine
              ? storyLine.code === 'MS'
                ? 'Main Story: '
                : 'Story Line ' + storyLine.code + ': '
              : ''}
            {challenge.eventTitle}
          </span>
        </p>
        <div
          className={`validation-box daily-challenge-condition${challenge.condition ? '' : ' daily-challenge-condition--regular'}`}
        >
          <h4>
            {challenge.condition
              ? challenge.mode === 'Adverse'
                ? 'Adverse Mode condition'
                : 'Challenge Mode condition'
              : 'Regular Stage'}
          </h4>
          <p>{challenge.condition || 'No additional condition added'}</p>
          {challenge.modifiers.length > 0 && (
            <ul className="daily-challenge-modifiers" aria-label="Selected stage modifiers">
              {challenge.modifiers.map((modifier) => (
                <li key={modifier.id}>
                  <strong>{modifier.label}:</strong> {modifier.text}
                </li>
              ))}
            </ul>
          )}
        </div>
        {challenge.bosses.length > 0 && (
          <section className="daily-challenge-bosses" aria-label="Stage bosses">
            <div className="daily-challenge-boss-list">
              {challenge.bosses.map((boss) => (
                <div className="daily-challenge-boss" key={boss.id}>
                  <img src={dailyChallengeBossUrl(boss.artwork)} alt={boss.name} />
                  <div className="daily-challenge-boss-info">
                    <h4>Boss</h4>
                    <p>{boss.name}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </section>
  )
}
