import { certificateId } from '../fields';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  RotateCcw,
  Check,
  Award,
  Menu,
  X,
  Code2,
  ListChecks,
  MessagesSquare,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth, getDashboardPath } from '../context/AuthContext';

// Both previews share the same answers, without saving a real attempt.
interface Demo {
  answers: number[];
  setAnswers: (answers: number[]) => void;
  index: number;
  setIndex: (index: number) => void;
}

function PortalLaptop({ answers, setAnswers, index, setIndex }: Demo) {
  const [tab, show] = useState(0);
  const question = samples[index];
  const total = answers.filter((a) => a >= 0).length;
  const score = samples.filter((s, i) => answers[i] === s.answer).length;
  const pending = answers.findIndex((a) => a < 0);
  function start(i: number) {
    setIndex(i);
    show(1);
  }
  return (
    <div className="lap" aria-label="Interactive candidate portal demo" role="region">
      <div className="lap-frame">
        <div className="lap-screen">
          <div className="lap-bar">
            <b>
              <ListChecks /> SkillAssess AI
            </b>
            <span>Candidate demo</span>
            <i>AK</i>
          </div>
          <div className="lap-tabs">
            {['Dashboard', 'Assessment', 'Results'].map((name, i) => (
              <button key={name} aria-pressed={tab === i} onClick={() => show(i)}>
                {name}
              </button>
            ))}
          </div>
          <div key={tab + '-' + index} className="lap-view">
            {tab === 0 && (
              <>
                <b className="lap-title">Welcome back, Areeba</b>
                <div className="lap-overview">
                  <div className="lap-card">
                    <b>Recent scores</b>
                    {['Excel', 'SQL', 'Python'].map((skill, i) => (
                      <div className="lap-stat" key={skill}>
                        {skill}
                        <span>
                          <i style={{ width: [92, 78, 85][i] + '%' }} />
                        </span>
                        {[92, 78, 85][i]}%
                      </div>
                    ))}
                  </div>
                  <div className="lap-card lap-mean">
                    <b>Average</b>
                    <div>
                      <svg viewBox="0 0 40 40">
                        <circle cx="20" cy="20" r="17" stroke="#eee5db" />
                        <circle
                          cx="20"
                          cy="20"
                          r="17"
                          stroke="#b5673e"
                          pathLength="100"
                          strokeDasharray="85 100"
                          strokeLinecap="round"
                        />
                      </svg>
                      85%
                    </div>
                  </div>
                </div>
                <div className="lap-bottom">
                  <div>
                    <b>Data essentials</b>
                    <small>{total} of 3 answered</small>
                  </div>
                  <button onClick={() => (pending < 0 ? show(2) : start(pending))}>
                    {pending < 0 ? 'Results' : total ? 'Resume' : 'Start test'} <ArrowRight />
                  </button>
                </div>
              </>
            )}
            {tab === 1 && (
              <>
                <b>
                  {index + 1} / 3 · {question.skill}
                </b>
                <div className="lap-prompt">
                  {index === 1
                    ? 'Which SQL keyword sorts totals from highest to lowest?'
                    : question.prompt}
                </div>
                <div className="lap-options">
                  {question.options.map((option, i) => (
                    <button
                      key={option}
                      aria-pressed={answers[index] === i}
                      onClick={() => setAnswers(answers.map((a, j) => (j === index ? i : a)))}
                    >
                      {option}
                    </button>
                  ))}
                </div>
                <div className="lap-bottom">
                  <span aria-live="polite">
                    {answers[index] < 0
                      ? 'Select an answer'
                      : answers[index] === question.answer
                        ? 'Correct!'
                        : 'Try again'}
                  </span>
                  <button onClick={() => (index === 2 ? show(2) : start(index + 1))}>
                    {index === 2 ? 'Results' : 'Next'} <ArrowRight />
                  </button>
                </div>
              </>
            )}
            {tab === 2 && (
              <>
                <b className="lap-title">{score} of 3 correct</b>
                <div className="lap-results">
                  {samples.map((s, i) => (
                    <button key={s.name} onClick={() => start(i)}>
                      {s.skill}
                      <span>
                        {answers[i] < 0 ? 'Start' : answers[i] === s.answer ? 'Correct' : 'Review'}{' '}
                        <ArrowUpRight />
                      </span>
                    </button>
                  ))}
                </div>
                <button
                  className="lap-clear"
                  onClick={() => {
                    setAnswers([-1, -1, -1]);
                    setIndex(0);
                    show(0);
                  }}
                >
                  <RotateCcw /> Reset demo
                </button>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="lap-base" />
    </div>
  );
}

// Examples stay local and never affect a candidate's record.
const samples = [
  {
    name: 'Multiple choice',
    icon: ListChecks,
    skill: 'Data analysis',
    prompt: 'A team resolved 48 of 60 tickets. What was its resolution rate?',
    options: ['72%', '80%', '88%'],
    answer: 1,
    reason: '48 divided by 60 gives 0.8, or 80%.',
  },
  {
    name: 'SQL',
    icon: Code2,
    skill: 'SQL',
    prompt: 'Complete the query to return the highest total first.',
    options: ['ASC', 'DESC', 'DISTINCT'],
    answer: 1,
    reason: 'DESC sorts the largest value first.',
  },
  {
    name: 'Scenario',
    icon: MessagesSquare,
    skill: 'Judgement',
    prompt: 'Sales doubled overnight after a data import. What do you do first?',
    options: ['Publish the figures', 'Remove the latest records', 'Check for duplicate entries'],
    answer: 2,
    reason: 'Validate the source before changing or reporting the data.',
  },
];
function Practice({ answers, setAnswers, index, setIndex }: Demo) {
  const current = samples[index];
  const correct = (i: number) => answers[i] === samples[i].answer;
  const next = samples.findIndex((_, i) => !correct(i));
  const count = answers.filter((a) => a >= 0).length;
  return (
    <section id="practice" className="lp-dark">
      <div className="lp-wrap">
        <div className="lp-row">
          <h2>Try an assessment</h2>
          <button
            className="lp-reset"
            onClick={() => {
              setAnswers([-1, -1, -1]);
              setIndex(0);
            }}
          >
            <RotateCcw size={16} /> Reset
          </button>
        </div>
        <div className="lp-tabs">
          {samples.map(({ name, icon: Icon }, i) => (
            <button key={name} aria-pressed={index === i} onClick={() => setIndex(i)}>
              <Icon size={18} />
              {name}
            </button>
          ))}
        </div>
        <div className="lp-grid">
          <article key={index} className="lp-question">
            <h3>{current.prompt}</h3>
            {index === 1 && (
              <code>
                SELECT region FROM reports ORDER BY total {current.options[answers[1]] || '___'} LIMIT 1
              </code>
            )}
            {current.options.map((option, i) => (
              <button
                key={i}
                aria-pressed={answers[index] === i}
                onClick={() => setAnswers(answers.map((v, j) => (index === j ? i : v)))}
              >
                <span>{'ABC'[i]}</span>
                {option}
                {answers[index] === i && correct(index) && <Check size={18} />}
              </button>
            ))}
            <div aria-live="polite">
              {answers[index] >= 0 && (correct(index) ? current.reason : 'Try again. ' + current.reason)}
            </div>
          </article>
          <aside>
            <h3>Skill profile</h3>
            {samples.map((s, i) => (
              <div className="lp-score" key={s.name}>
                <div className="lp-row">
                  {s.skill}
                  <small>{answers[i] < 0 ? 'Unanswered' : correct(i) ? 'Correct' : 'Review'}</small>
                </div>
                <div>
                  <span
                    style={{
                      width: answers[i] < 0 ? '0' : '100%',
                      background: correct(i) ? '#97c2ae' : '#eb9e71',
                    }}
                  />
                </div>
              </div>
            ))}
            <div aria-live="polite">
              {count === 0 ? (
                '0 of 3 answered'
              ) : next < 0 ? (
                '3 of 3 correct'
              ) : (
                <button className="lp-next" onClick={() => setIndex(next)}>
                  Practise {samples[next].skill.toLowerCase()} <ArrowRight size={17} />
                </button>
              )}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

// Recruiter preview updates the sample result when the pass mark moves.
function Review() {
  const [mark, setMark] = useState(75);
  return (
    <section id="review" className="lp-wrap lp-split">
      <div>
        <h2>Recruiter review</h2>
        <label htmlFor="lp-mark" className="lp-row">
          Pass mark <strong>{mark}%</strong>
        </label>
        <input
          id="lp-mark"
          type="range"
          min="40"
          max="100"
          value={mark}
          onChange={(e) => setMark(Number(e.target.value))}
        />
      </div>
      <div className="lp-list">
        <h3>Sample results</h3>
        {[92, 78, 65].map((score, i) => (
          <div className="lp-row" key={score}>
            <span>{['Areeba Khan', 'Ali Malik', 'Sara Ahmed'][i]}</span>
            <strong>{score}%</strong>
            <span key={String(score >= mark)} className={score >= mark ? 'lp-pass' : 'lp-low'}>
              {score >= mark ? 'Passed' : 'Below mark'}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

// Public navigation and the live certificate lookup.
export function LandingPage() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>([-1, -1, -1]);
  const demo = { answers, setAnswers, index, setIndex };
  const navigate = useNavigate();
  return (
    <main id="top" className="lp">
      <style>{landingStyles}</style>
      <header className="lp-wrap lp-row">
        <Link to="/">
          <BrandLogo size="lg" />
        </Link>
        <nav className={open ? 'lp-open' : ''} onClick={() => setOpen(false)}>
          <a href="#practice">Assessments</a>
          <a href="#review">For recruiters</a>
          <a href="#credentials">Certificates</a>
        </nav>
        <Link className="lp-sign" to={user ? getDashboardPath(user.role) : '/login'}>
          {user ? 'Dashboard' : 'Sign in'} <ArrowUpRight size={17} />
        </Link>
        <button
          className="lp-menu"
          aria-label="Toggle navigation"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </header>
      <section className="lp-wrap lp-hero">
        <div>
          <h1>
            Show your <br />
            skills.
            <br />
            <em>Go further.</em>
          </h1>
          <div className="lp-actions">
            <Link className="lp-primary" to={user ? getDashboardPath(user.role) : '/register'}>
              {user ? 'Open dashboard' : 'Get started'} <ArrowRight size={19} />
            </Link>
            <a href="#practice">
              Try a sample <ArrowUpRight size={17} />
            </a>
          </div>
        </div>
        <PortalLaptop {...demo} />
      </section>
      <Practice {...demo} />
      <Review />
      <section className="lp-cert" id="credentials">
        <div className="lp-wrap lp-split">
          <div className="lp-paper">
            <Award size={42} />
            <strong>Certificate of Achievement</strong>
            <em>Areeba Khan</em>Data analysis · Sample
          </div>
          <div>
            <h2>Verify a certificate</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (code.trim()) navigate('/verify/' + encodeURIComponent(code.trim()));
              }}
            >
              <input
                aria-label="Certificate ID"
                placeholder="Certificate ID"
                required

                maxLength={64}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  e.target.setCustomValidity(
                    certificateId.test(e.target.value.trim())
                      ? ''
                      : 'Enter the full SA- code printed on your certificate.',
                  );
                }}
              />
              <button className="lp-primary">
                <ShieldCheck size={20} /> Verify
              </button>
            </form>
          </div>
        </div>
      </section>
      <footer className="lp-wrap lp-row">
        <BrandLogo size="sm" />
        <a href="#top" onClick={() => window.scrollTo(0, 0)}>
          Back to top ↑
        </a>
      </footer>
    </main>
  );
}

// Page styles travel with this component.
const landingStyles = `
/* The public page uses the same colours as the portal. */
.lp {
  --ink: #2a2521;
  --rust: #a75430;
  --green: #385a53;
  --cream: #f7f3ec;
  background: var(--cream);
  color: var(--ink);
  font-size: 16px;
}
.lp .lp-wrap {
  width: 88%;
  max-width: 1260px;
  margin: auto;
}
.lp .lp-row,
.lp nav,
.lp-actions,
.lp a,
.lp button,
.lp-tabs,
.lp form {
  display: flex;
  align-items: center;
  gap: 10px;
}
.lp .lp-row {
  justify-content: space-between;
}
.lp a,
.lp button {
  font-weight: 600;
  font-size: 15px;
  text-decoration: none;
  color: inherit;
  transition:
    background 0.2s,
    color 0.2s,
    transform 0.2s;
}
.lp button {
  border: none;
  background: none;
  padding: 0;
  cursor: pointer;
}
.lp a:hover,
.lp button:hover {
  color: var(--rust);
}
.lp h1,
.lp h2,
.lp h3 {
  font-weight: 700;
  color: inherit;
  margin: 0;
  letter-spacing: -0.05em;
}
.lp h2 {
  font-size: clamp(32px, 3.5vw, 52px);
}
.lp h3 {
  font-size: clamp(21px, 2vw, 29px);
  letter-spacing: -0.035em;
  line-height: 1.3;
  margin-bottom: 22px;
}
/* Header and hero */
.lp header {
  height: 92px;
  border-bottom: 1px solid #dfd6ca;
  position: relative;
  z-index: 3;
}
.lp nav {
  gap: clamp(20px, 3vw, 54px);
}
.lp .lp-menu {
  display: none;
}
.lp .lp-sign {
  border: 1px solid var(--ink);
  padding: 11px 20px;
  border-radius: 30px;
}
.lp .lp-sign:hover {
  background: var(--ink);
  color: white;
}
.lp-hero {
  display: grid;
  grid-template-columns: 46% 54%;
  align-items: center;
  padding: clamp(48px, 5.2vw, 84px) 0;
}
.lp-hero > div {
  position: relative;
  z-index: 1;
  animation: lp-in 0.65s ease-out;
}
.lp h1 {
  font-size: clamp(64px, 7.6vw, 110px);
  line-height: 0.96;
  letter-spacing: -0.071em;
}
.lp em {
  font-family: Georgia, 'Times New Roman', serif;
  font-weight: 400;
}
.lp h1 em {
  display: block;
  white-space: nowrap;
  color: var(--rust);
  letter-spacing: -0.065em;
  margin-top: 0.07em;
  font-size: 1.06em;
}
.lp-actions {
  margin-top: 42px;
  gap: 30px;
  flex-wrap: wrap;
}
.lp .lp-primary {
  background: var(--rust);
  color: white;
  border-radius: 30px;
  padding: 16px 26px;
  gap: 14px;
  justify-content: center;
}
.lp .lp-primary:hover {
  background: #884020;
  color: white;
  transform: translateY(-3px);
}
.lp-actions svg {
  transition: transform 0.25s;
}
.lp-actions a:hover svg {
  transform: translateX(4px);
}
/* Laptop shell and responsive portal screen */
.lp .lap{container-type:inline-size;min-width:0;width:100%;margin:42px auto}
.lap-frame{position:relative;width:91%;margin:auto;padding:2.6cqw 1.6cqw 2cqw;background:#262421;border:.38cqw solid #aca79f;border-radius:3cqw 3cqw .6cqw .6cqw;box-shadow:0 3cqw 5cqw #3c2c201e}
.lap-frame:before{content:'';position:absolute;top:.85cqw;left:50%;width:.85cqw;height:.85cqw;background:#696863;border-radius:50%}
.lap-base{position:relative;height:2.6cqw;background:linear-gradient(#e0dad0 20%,#beb9b1 55%,#88847d);border-radius:.4cqw .4cqw 5cqw 5cqw;box-shadow:0 2cqw 2.6cqw #39291842}
.lap-base:after{content:'';display:block;margin:auto;width:19%;height:1.1cqw;background:#99948c;border-radius:0 0 2cqw 2cqw}
.lap-screen{border-radius:1.25cqw;background:var(--cream);font-size:2.15cqw;line-height:1.35;overflow:hidden}
.lp .lap button{font-size:inherit;gap:1cqw;line-height:inherit}
.lap svg{width:2.8cqw;height:2.8cqw}
.lap-bar,.lap-bar b,.lap-tabs,.lap-bottom,.lap-results button,.lap-results span{display:flex;align-items:center;gap:1.5cqw}
.lap-bar{background:#302a25;color:white;padding:1.55cqw 3.7cqw}
.lap-bar span{margin-left:auto;color:#efe4d5}
.lap-bar b{font-size:2.55cqw;gap:1cqw}
.lap-bar svg{color:#efa373;width:3.6cqw;height:3.6cqw}
.lap-bar i{display:grid;place-items:center;background:#b5673e;border-radius:50%;width:4.5cqw;height:4.5cqw;font:600 1.95cqw system-ui}
.lap-tabs{padding:0 4cqw;gap:5cqw;background:white;border-bottom:1px solid #e7ded3}
.lap-tabs button{padding:1.7cqw 0;border-bottom:.5cqw solid transparent}
.lap-tabs button[aria-pressed=true]{border-color:var(--rust);color:var(--rust)}
.lap-view{display:flex;flex-direction:column;min-height:45cqw;padding:3cqw 4cqw;gap:2.2cqw;animation:lp-in .35s ease-out}
.lap-title{font-size:3.4cqw;letter-spacing:-.04em}
.lap-overview{display:grid;grid-template-columns:2fr 1fr;gap:2cqw}
.lap-card,.lap-results,.lap-options button{background:white;border:1px solid #e6dcd1;border-radius:1.6cqw;padding:2.25cqw}
.lap-stat{display:grid;grid-template-columns:9cqw 1fr 6cqw;gap:1.5cqw;align-items:center;margin-top:1.7cqw}
.lap-stat span{background:#efeae0}
.lap-stat i,.lap-stat span{display:block;height:1.2cqw;border-radius:1cqw}
.lap-stat i{background:var(--green);transform-origin:left;animation:lap-grow .75s ease-out}
.lap-mean{text-align:center}
.lap-mean div{display:grid;place-items:center;position:relative;width:14cqw;height:14cqw;margin:1.4cqw auto 0;font-size:3.4cqw;font-weight:bold}
.lap-mean svg{width:100%;height:100%;position:absolute;transform:rotate(-90deg);fill:none;stroke-width:3.6}
.lap-mean circle:last-child{animation:lap-ring 1s ease-out}
.lap-bottom{margin-top:auto;justify-content:space-between;background:#e4ebe6;color:#274940;padding:1.8cqw 2.4cqw;border-radius:1.6cqw}
.lap-bottom small{display:block;font-size:2cqw}
.lp .lap-bottom button{background:var(--green);color:white;padding:1.6cqw 2.6cqw;border-radius:1cqw}
.lp .lap-bottom button:hover{background:#223c36}
.lap-prompt{font-size:2.55cqw;font-weight:600}
.lap-options{display:flex;gap:1cqw;flex-wrap:wrap}
.lp .lap-options button{padding:1.2cqw 1.8cqw;border:1px solid #cbbdaf;background:white}
.lp .lap-options button[aria-pressed=true]{background:var(--green);color:white}
.lp .lap-results button{width:100%;justify-content:space-between;padding:1.9cqw 0}
.lap-results span,.lp .lap-clear{color:var(--rust)}
@keyframes lap-grow{from{transform:scaleX(0)}}
@keyframes lap-ring{from{stroke-dasharray:0 100}}
@media(max-width:760px){.lp .lap{margin:38px auto 10px;max-width:560px}.lap-screen{font-size:max(2.15cqw,11px)}.lap-view{min-height: max(45cqw,205px)}.lap-bar b,.lap-prompt{font-size:max(2.55cqw,12px)}.lap-stat{grid-template-columns:39px 1fr 29px}.lap-title{font-size:16px}.lap-bottom small{font-size:10px}.lp .lap button{min-height:28px}.lap-options button{flex:auto;justify-content:center}}
/* Practice questions and live skill bars */
.lp-dark {
  background: var(--ink);
  color: var(--cream);
  padding: 68px 0 86px;
}
.lp .lp-reset,
.lp .lp-next {
  color: #efb58e;
}
.lp-dark button:hover {
  color: white;
}
.lp-tabs {
  margin: 28px 0;
  flex-wrap: wrap;
}
.lp-tabs button {
  border-radius: 24px;
  padding: 11px 19px;
  border: 1px solid #73685f;
  color: #f2e6da;
}
.lp-tabs button[aria-pressed='true'],
.lp-tabs button:hover {
  background: var(--cream);
  color: var(--ink);
}
.lp-grid {
  display: grid;
  grid-template-columns: 1.55fr 1fr;
  align-items: center;
  gap: 8%;
}
.lp-question {
  border-radius: 18px;
  background: var(--cream);
  padding: clamp(20px, 3vw, 40px);
  color: var(--ink);
  animation: lp-in 0.35s ease-out;
}
.lp-question button {
  width: 100%;
  border: 1px solid #d8cdbd;
  border-radius: 10px;
  padding: 10px 14px;
  margin: 10px 0;
  text-align: left;
}
.lp-question button span {
  border: 1px solid #d8cdbd;
  padding: 4px;
  width: 30px;
  text-align: center;
  font-size: 13px;
  border-radius: 6px;
}
.lp-question button:hover,
.lp-question button[aria-pressed='true'] {
  border-color: var(--green);
  background: #e4eee6;
  color: var(--green);
}
.lp-question code {
  display: block;
  color: var(--rust);
  margin-bottom: 20px;
}
.lp-question > div {
  min-height: 24px;
  color: var(--green);
  font-size: 14px;
}
.lp-score {
  margin: 24px 0;
}
.lp-score small {
  color: #d8cdbd;
}
.lp-score > div:last-child {
  margin-top: 10px;
  height: 6px;
  border-radius: 10px;
  background: #534b43;
  overflow: hidden;
}
.lp-score span {
  display: block;
  height: 100%;
  transition:
    width 0.55s ease,
    background 0.3s;
}
/* Recruiter and credential previews */
.lp-split {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10%;
  align-items: center;
  padding: 90px 0;
}
.lp label,
.lp form {
  margin-top: 30px;
}
.lp input[type='range'] {
  width: 100%;
  accent-color: var(--rust);
  cursor: pointer;
  margin-top: 15px;
}
.lp-list {
  background: white;
  padding: 30px;
  border: 1px solid #ded6ca;
  border-radius: 16px;
}
.lp-list .lp-row {
  border-top: 1px solid #ede7dd;
  padding: 15px 0;
  font-size: 15px;
}
.lp-list strong {
  margin-left: auto;
}
.lp-pass,
.lp-low {
  font-size: 13px;
  width: 94px;
  text-align: center;
  border-radius: 20px;
  padding: 6px 0;
  animation: lp-in 0.3s ease-out;
}
.lp-pass {
  background: #e5eee9;
  color: var(--green);
}
.lp-low {
  background: #fae8dc;
  color: #94421f;
}
.lp-cert {
  background: var(--green);
  color: white;
}
.lp-paper {
  display: grid;
  justify-items: center;
  gap: 14px;
  text-align: center;
  background: var(--cream);
  color: var(--green);
  border: 4px double var(--green);
  outline: 10px solid var(--cream);
  margin: 12px;
  padding: 42px 14px;
  transform: rotate(-3deg);
  transition: transform 0.4s;
  font-size: 14px;
}
.lp-paper:hover {
  transform: rotate(0);
}
.lp-paper strong,
.lp-paper em {
  font:
    bold clamp(20px, 2vw, 32px) Georgia,
    serif;
}
.lp-paper em {
  font-weight: normal;
  font-style: italic;
}
.lp-paper svg {
  color: var(--rust);
}
.lp form input {
  min-width: 0;
  flex: 1;
  padding: 15px 20px;
  border: none;
  border-radius: 30px;
}
.lp form button {
  background: var(--ink);
}
.lp footer {
  padding: 32px 0;
}
@keyframes lp-in {
  from {
    opacity: 0;
    translate: 0 14px;
  }
  to {
    opacity: 1;
    translate: 0;
  }
}
/* Compact navigation and stacked previews */
@media (max-width: 900px) {
  .lp header {
    height: 76px;
  }
  .lp .lp-menu {
    display: flex;
  }
  .lp .lp-sign {
    margin-left: auto;
    padding: 9px 13px;
    font-size: 14px;
  }
  .lp nav {
    display: none;
  }
  .lp nav.lp-open {
    position: absolute;
    top: 100%;
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: start;
    padding: 24px;
    background: var(--cream);
    box-shadow: 0 14px 18px #34291f15;
  }
  .lp-actions {
    gap: 14px;
  }
  .lp-grid,
  .lp-split {
    gap: 34px;
  }
  .lp form {
    flex-wrap: wrap;
  }
  .lp-list {
    padding: 20px;
  }
}
@media (max-width: 760px) {
  .lp-hero,
  .lp-split,
  .lp-grid {
    grid-template-columns: 100%;
  }
  .lp-hero,
  .lp-split,
  .lp-dark {
    padding: 48px 0;
  }
  .lp h1 {
    font-size: clamp(53px, 12.7vw, 80px);
  }
  .lp h1 br:first-child {
    display: none;
  }
  .lp h1 {
    word-spacing: 0;
  }
  .lp h1::first-line {
    letter-spacing: -0.07em;
  }
  .lp-actions {
    margin-top: 25px;
    gap: 22px;
  }
  .lp .lp-primary {
    padding: 13px 18px;
    font-size: 14px;
  }
  .lp-tabs {
    gap: 6px;
  }
  .lp-tabs button {
    font-size: 13px;
    padding: 9px 11px;
  }
  .lp-tabs svg,
  .lp .lp-sign svg {
    display: none;
  }
  .lp-list .lp-row {
    font-size: 13px;
  }
  .lp .lp-reset {
    font-size: 13px;
  }
  .lp header > a:first-child {
    zoom: 0.83;
  }
  .lp form input {
    width: 100%;
    flex: auto;
  }
  .lp footer a {
    font-size: 13px;
  }
}
@media (max-width: 430px) {
  .lp h2 {
    font-size: 27px;
  }
  .lp-tabs button {
    font-size: 12px;
    padding: 8px;
  }
  .lp-actions {
    gap: 14px;
  }
  .lp header > a:first-child {
    zoom: 0.72;
  }
}
@media (prefers-reduced-motion: reduce) {
  .lp * {
    animation: none !important;
    transition: none !important;
  }
}
`;
