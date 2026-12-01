import { useMemo, useState } from 'react';
// eslint-disable-next-line no-unused-vars -- motion.div JSX ichida ishlatiladi
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play, CheckCircle2, XCircle, RotateCcw, Search, BookOpen,
  ClipboardCheck, ArrowRight, Trophy, X, GraduationCap, ChevronLeft,
} from 'lucide-react';
import questionsBySubject from './questions.json';
import './index.css';

const TEST_SIZE = 20;
const SUBJECTS = Object.keys(questionsBySubject);
const SUBJECT_KEY = 'test-subject-v1';
const HISTORY_KEY = 'test-history-v1';
const LETTERS = 'ABCDEF';

// Hujjatda lotin harflari orasida kirill "о", "а", "е" kabilar uchraydi,
// apostrof ham har xil. Qidiruv uchun hammasini bir xil ko'rinishga keltiramiz.
// Har bir belgi bitta belgiga almashadi, shuning uchun indekslar originalga mos qoladi.
const CYR = { 'а': 'a', 'в': 'b', 'е': 'e', 'к': 'k', 'м': 'm', 'н': 'h', 'о': 'o', 'р': 'p', 'с': 'c', 'т': 't', 'у': 'y', 'х': 'x', 'і': 'i' };
const squash = (s) => s.replace(/\s+/g, ' ');
const norm = (s) =>
  squash(s).toLowerCase()
    .replace(/[авекмнорстухі]/g, (ch) => CYR[ch])
    .replace(/[‘’ʻʼ`´]/g, "'");

function Highlight({ text, query }) {
  const q = norm(query.trim());
  if (!q) return text;
  const src = squash(text);
  const hay = norm(src);
  const out = [];
  let from = 0;
  for (let i = hay.indexOf(q); i !== -1; i = hay.indexOf(q, i + q.length)) {
    if (i > from) out.push(src.slice(from, i));
    out.push(<mark key={i}>{src.slice(i, i + q.length)}</mark>);
    from = i + q.length;
  }
  out.push(src.slice(from));
  return out;
}

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const grade = (pct) =>
  pct >= 86 ? { mark: 5, label: "A'lo", color: 'var(--success)' }
    : pct >= 71 ? { mark: 4, label: 'Yaxshi', color: 'var(--good)' }
      : pct >= 56 ? { mark: 3, label: 'Qoniqarli', color: 'var(--warning)' }
        : { mark: 2, label: 'Qoniqarsiz', color: 'var(--error)' };

const loadHistory = (key) => {
  try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; }
};

const isRight = (a) => a.options[a.picked].c;

/* ---------------------------- 1-menyu: Test ---------------------------- */

function TestMode({ questions, subject }) {
  const historyKey = `${HISTORY_KEY}:${subject}`;
  const [state, setState] = useState('start'); // start | playing | results
  const [items, setItems] = useState([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [answers, setAnswers] = useState([]); // {q, options, picked}
  const [history, setHistory] = useState(() => loadHistory(historyKey));

  const start = () => {
    // Savollar ham, variantlar ham har safar aralashtiriladi
    setItems(shuffle(questions).slice(0, TEST_SIZE).map((q) => ({ ...q, o: shuffle(q.o) })));
    setIndex(0);
    setPicked(null);
    setAnswers([]);
    setState('playing');
  };

  const score = answers.filter(isRight).length;

  const next = (all = answers) => {
    if (index + 1 < items.length) {
      setIndex(index + 1);
      setPicked(null);
      return;
    }
    const entry = { score: all.filter(isRight).length, total: items.length, date: new Date().toISOString() };
    const h = [entry, ...history].slice(0, 50);
    setHistory(h);
    localStorage.setItem(historyKey, JSON.stringify(h));
    setState('results');
  };

  const choose = (i) => {
    if (picked !== null) return;
    const cur = items[index];
    const all = [...answers, { q: cur.q, options: cur.o, picked: i }];
    setPicked(i);
    setAnswers(all);
    // To'g'ri bo'lsa o'zi keyingisiga o'tadi; xato bo'lsa to'g'ri javobni ko'rib, "Keyingi" bosiladi
    if (cur.o[i].c) setTimeout(() => next(all), 900);
  };

  const best = history.reduce((m, h) => Math.max(m, h.score), 0);

  if (state === 'start') {
    return (
      <motion.div className="card center" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <ClipboardCheck size={48} className="accent" />
        <h2>Test ishlash</h2>
        <p className="muted">
          {questions.length} ta savol ichidan tasodifiy <b>{TEST_SIZE} ta</b> savol beriladi.
          Javob belgilanganda to'g'ri yoki xato ekani darhol ko'rsatiladi.
        </p>
        <button className="btn primary big" onClick={start}><Play size={22} /> Testni boshlash</button>
        {history.length > 0 && <Rating history={history} best={best} />}
      </motion.div>
    );
  }

  if (state === 'results') {
    const pct = Math.round((score / items.length) * 100);
    const g = grade(pct);
    const wrong = answers.filter((a) => !isRight(a));
    return (
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
        <div className="card center">
          <Trophy size={44} style={{ color: g.color }} />
          <h2>Natija</h2>
          <div className="score" style={{ color: g.color }}>
            {score}<span>/ {items.length}</span>
          </div>
          <div className="grade" style={{ background: g.color }}>{pct}% · Baho: {g.mark} ({g.label})</div>
          <div className="stats">
            <span className="ok"><CheckCircle2 size={18} /> To'g'ri: {score}</span>
            <span className="bad"><XCircle size={18} /> Xato: {wrong.length}</span>
          </div>
          <button className="btn primary big" onClick={start}><RotateCcw size={20} /> Qayta boshlash</button>
          <Rating history={history} best={best} />
        </div>

        {wrong.length > 0 && (
          <div className="card">
            <h3>Xato qilingan savollar</h3>
            {wrong.map((a, k) => (
              <div key={k} className="review">
                <div className="review-q">{a.q}</div>
                <div className="pill bad"><XCircle size={16} /> Sizning javobingiz: {a.options[a.picked].t}</div>
                <div className="pill ok"><CheckCircle2 size={16} /> To'g'ri javob: {a.options.find((o) => o.c).t}</div>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    );
  }

  const cur = items[index];
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={index}
        className="card"
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -24 }}
        transition={{ duration: 0.25 }}
      >
        <div className="topline">
          <span>Savol {index + 1} / {items.length}</span>
          <span><span className="ok">✓ {score}</span> · <span className="bad">✗ {answers.length - score}</span></span>
        </div>
        <div className="progress"><div style={{ width: `${(answers.length / items.length) * 100}%` }} /></div>

        <h3 className="qtext">{cur.q}</h3>

        <div className="options">
          {cur.o.map((o, i) => {
            let cls = '';
            if (picked !== null) cls = o.c ? 'correct' : i === picked ? 'wrong' : 'dim';
            return (
              <button key={i} className={`option ${cls}`} onClick={() => choose(i)} disabled={picked !== null}>
                <span className="letter">{LETTERS[i]}</span>
                <span className="otext">{o.t}</span>
                {cls === 'correct' && <CheckCircle2 size={22} />}
                {cls === 'wrong' && <XCircle size={22} />}
              </button>
            );
          })}
        </div>

        {picked !== null && (
          <motion.div className={`feedback ${cur.o[picked].c ? 'ok' : 'bad'}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {cur.o[picked].c
              ? <span><CheckCircle2 size={20} /> To'g'ri!</span>
              : <span><XCircle size={20} /> Xato. To'g'ri javob yashil rangda.</span>}
            {!cur.o[picked].c && (
              <button className="btn primary" onClick={() => next()}>
                {index + 1 < items.length ? 'Keyingi' : "Natijani ko'rish"} <ArrowRight size={18} />
              </button>
            )}
          </motion.div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

function Rating({ history, best }) {
  const top = [...history].sort((a, b) => b.score - a.score || b.date.localeCompare(a.date)).slice(0, 5);
  return (
    <div className="rating">
      <div className="rating-head">
        <span><Trophy size={16} /> Reyting (top 5)</span>
        <span className="muted">Eng yaxshi: <b>{best} / {TEST_SIZE}</b> · Urinishlar: {history.length}</span>
      </div>
      {top.map((h, i) => {
        const pct = (h.score / h.total) * 100;
        return (
          <div key={h.date} className="rating-row">
            <span className="place">{i + 1}</span>
            <span className="bar"><span style={{ width: `${pct}%`, background: grade(pct).color }} /></span>
            <b>{h.score}/{h.total}</b>
            <span className="muted small">
              {new Date(h.date).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ---------------------- 2-menyu: Barcha savollar ---------------------- */

function AllQuestions({ questions }) {
  const [query, setQuery] = useState('');
  const [onlyCorrect, setOnlyCorrect] = useState(false);
  const [onlyQuestions, setOnlyQuestions] = useState(false);

  const index = useMemo(() => questions.map((q) => ({
    ...q,
    qhay: norm(q.q),
    hay: norm([q.q, ...q.o.map((o) => o.t)].join(' ')),
  })), [questions]);

  const list = useMemo(() => {
    const q = norm(query.trim());
    if (!q) return index;
    // "Faqat savollar orasidan" belgilansa, javob variantlari qidiruvga kirmaydi
    return index.filter((x) => (onlyQuestions ? x.qhay : x.hay).includes(q) || String(x.id) === q);
  }, [index, query, onlyQuestions]);

  return (
    <div>
      <div className="searchbar">
        <Search size={20} />
        <input
          placeholder={onlyQuestions ? "Faqat savollar orasidan qidirish..." : "Savol yoki javob bo'yicha qidirish..."}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && <button className="icon" onClick={() => setQuery('')} aria-label="Tozalash"><X size={18} /></button>}
      </div>
      <div className="toolbar">
        <span className="muted">Topildi: <b>{list.length}</b> / {questions.length}</span>
        <div className="toggles">
          <label className="toggle">
            <input type="checkbox" checked={onlyQuestions} onChange={(e) => setOnlyQuestions(e.target.checked)} />
            Faqat savollar orasidan
          </label>
          <label className="toggle">
            <input type="checkbox" checked={onlyCorrect} onChange={(e) => setOnlyCorrect(e.target.checked)} />
            Faqat to'g'ri javoblar
          </label>
        </div>
      </div>

      {list.length === 0 && <div className="card center muted">Hech narsa topilmadi</div>}

      {list.map((q) => (
        <div key={q.id} className="card qcard">
          <div className="qhead">
            <span className="num">{q.id}</span>
            <span className="qtext"><Highlight text={q.q} query={query} /></span>
          </div>
          <div className="answers">
            {q.o.map((o, i) => (onlyCorrect && !o.c ? null : (
              <div key={i} className={`answer ${o.c ? 'correct' : ''}`}>
                <span className="letter">{LETTERS[i]}</span>
                <span className="otext"><Highlight text={o.t} query={onlyQuestions ? '' : query} /></span>
                {o.c && <CheckCircle2 size={20} />}
              </div>
            )))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------- 0-menyu: Fan tanlash ------------------------ */

const loadSubject = () => {
  const saved = localStorage.getItem(SUBJECT_KEY);
  return SUBJECTS.includes(saved) ? saved : null;
};

function SubjectPicker({ onPick }) {
  return (
    <motion.div className="card center" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <GraduationCap size={48} className="accent" />
      <h2>Fanni tanlang</h2>
      <p className="muted">TDAU · "Agroiqtisodiyot" kafedrasi</p>
      <div className="subject-list">
        {SUBJECTS.map((s) => (
          <button key={s} className="subject-item" onClick={() => onPick(s)}>
            <span>{s}</span>
            <span className="muted small">{questionsBySubject[s].length} ta savol</span>
            <ArrowRight size={18} />
          </button>
        ))}
      </div>
    </motion.div>
  );
}

/* -------------------------------- App -------------------------------- */

export default function App() {
  const [subject, setSubject] = useState(() => loadSubject() ?? (SUBJECTS.length === 1 ? SUBJECTS[0] : null));
  const [tab, setTab] = useState('test');

  const pickSubject = (s) => {
    localStorage.setItem(SUBJECT_KEY, s);
    setSubject(s);
    setTab('test');
  };

  if (!subject) {
    return <div className="app"><SubjectPicker onPick={pickSubject} /></div>;
  }

  const questions = questionsBySubject[subject];

  return (
    <div className="app">
      <header className="header">
        {SUBJECTS.length > 1 && (
          <button className="btn back" onClick={() => setSubject(null)}>
            <ChevronLeft size={18} /> Fanni almashtirish
          </button>
        )}
        <h1>{subject}</h1>
        <p>TDAU · "Agroiqtisodiyot" kafedrasi · {questions.length} ta test savoli</p>
      </header>

      <nav className="tabs">
        <button className={`tab ${tab === 'test' ? 'active' : ''}`} onClick={() => setTab('test')}>
          <ClipboardCheck size={20} /> Test ishlash
        </button>
        <button className={`tab ${tab === 'all' ? 'active' : ''}`} onClick={() => setTab('all')}>
          <BookOpen size={20} /> Barcha savollar
        </button>
      </nav>

      {/* Menyu almashganda test holati yo'qolmasligi uchun ikkalasi ham saqlanadi, faqat yashiriladi.
          key={subject} - fan almashtirilganda holat (test, qidiruv) tozalanib qayta boshlansin. */}
      <div hidden={tab !== 'test'}><TestMode key={subject} questions={questions} subject={subject} /></div>
      <div hidden={tab !== 'all'}><AllQuestions key={subject} questions={questions} /></div>
    </div>
  );
}
