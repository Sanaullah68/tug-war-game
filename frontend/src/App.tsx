import { useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { motion } from "framer-motion";
import { api } from "./api";
import "./App.css";

interface Question {
  id: number;
  text: string;
  answer: number;
}
interface ApiQuestion {
  id?: number;
  text?: string;
  question?: string;
  prompt?: string;
  answer?: number | string;
}

type Team = "A" | "B";
type Winner = Team | "DRAW" | null;

const TOTAL_QUESTIONS = 10;
const WIN_STEPS = 5;

function CartoonKid({ side }: { side: "left" | "right" }) {
  return (
    <div className={`kid ${side}`}>
      <div className="head">
        <span className="eye" />
        <span className="eye" />
        <span className="smile" />
      </div>
      <div className="torso" />
      <div className="arm armOne" />
      <div className="arm armTwo" />
      <div className="leg legOne" />
      <div className="leg legTwo" />
    </div>
  );
}

export default function App() {
  const [grade, setGrade] = useState(1);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [rope, setRope] = useState(0);
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [answerA, setAnswerA] = useState("");
  const [answerB, setAnswerB] = useState("");
  const [attemptedA, setAttemptedA] = useState(false);
  const [attemptedB, setAttemptedB] = useState(false);
  const [lastPullTeam, setLastPullTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("Choose grade and press Start.");
  const confettiPieces = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: `${(i * 13) % 100}%`,
        delay: `${(i % 7) * 0.14}s`,
        duration: `${1.8 + (i % 5) * 0.25}s`,
        color: ["#f87171", "#60a5fa", "#fbbf24", "#34d399", "#a78bfa"][i % 5],
      })),
    [],
  );

  const current = questions[index] ?? null;

  const winner = useMemo<Winner>(() => {
    if (!questions.length) {
      return null;
    }

    if (rope >= WIN_STEPS) {
      return "A";
    }

    if (rope <= -WIN_STEPS) {
      return "B";
    }

    if (index >= questions.length) {
      if (rope > 0) {
        return "A";
      }
      if (rope < 0) {
        return "B";
      }
      return "DRAW";
    }

    return null;
  }, [index, questions.length, rope]);

  const isPlaying = !loading && !!current && !winner;
  const ropeX = rope * 35;

  async function startGame() {
    setLoading(true);
    setMessage("Loading questions...");

    try {
      const res = await api.get<{ questions?: ApiQuestion[] }>("/questions", {
        params: { grade, count: TOTAL_QUESTIONS },
      });

      const normalizedQuestions: Question[] = (res.data.questions ?? [])
        .map((q, idx) => {
          const text = q.text ?? q.question ?? q.prompt ?? "";
          const answer = Number(q.answer);
          if (!text || !Number.isFinite(answer)) {
            return null;
          }

          return {
            id: q.id ?? idx + 1,
            text,
            answer,
          };
        })
        .filter((q): q is Question => q !== null);

      setQuestions(normalizedQuestions);
      setIndex(0);
      setRope(0);
      setScoreA(0);
      setScoreB(0);
      setAnswerA("");
      setAnswerB("");
      setAttemptedA(false);
      setAttemptedB(false);
      setLastPullTeam(null);
      setMessage(
        normalizedQuestions.length
          ? "Game started. Both teams can try this question."
          : "No valid questions received from API.",
      );
    } catch {
      setQuestions([]);
      setMessage("Failed to load questions. Check Laravel API server.");
    } finally {
      setLoading(false);
    }
  }

  function nextQuestion() {
    setIndex((prev) => prev + 1);
    setAnswerA("");
    setAnswerB("");
    setAttemptedA(false);
    setAttemptedB(false);
    setLastPullTeam(null);
  }

  function submitAnswer(team: Team) {
    if (!isPlaying) {
      return;
    }

    if (team === "A" && attemptedA) {
      return;
    }
    if (team === "B" && attemptedB) {
      return;
    }

    const raw = team === "A" ? answerA : answerB;
    const value = Number(raw.trim());

    if (raw.trim() === "" || !Number.isFinite(value)) {
      setMessage(`Team ${team}: please enter a valid number.`);
      return;
    }

    if (team === "A") {
      setAttemptedA(true);
    } else {
      setAttemptedB(true);
    }

    if (value === current.answer) {
      const nextRope = Math.max(
        -WIN_STEPS,
        Math.min(WIN_STEPS, rope + (team === "A" ? 1 : -1)),
      );
      setRope(nextRope);
      setLastPullTeam(team);
      window.setTimeout(() => setLastPullTeam(null), 450);

      if (team === "A") {
        setScoreA((prev) => prev + 1);
      } else {
        setScoreB((prev) => prev + 1);
      }

      if (Math.abs(nextRope) >= WIN_STEPS) {
        setMessage(`Team ${team} answered correctly and won the match.`);
        return;
      }

      setMessage(`Team ${team} answered correctly. Next question.`);
      nextQuestion();
      return;
    }

    const hasBothAttempts = team === "A" ? attemptedB : attemptedA;
    if (hasBothAttempts) {
      setMessage(`No point this round. Correct answer was ${current.answer}.`);
      nextQuestion();
      return;
    }

    setMessage(`Team ${team} is wrong. Other team can still try.`);
  }

  return (
    <div className="container">
      <div className="card">
        <h1>Math Tug of War</h1>
        <p className="subtitle">Solve fast, pull hard, and win the trophy.</p>

        {winner && winner !== "DRAW" && (
          <>
            <div className="confettiLayer" aria-hidden>
              {confettiPieces.map((piece) => {
                const style: CSSProperties = {
                  left: piece.left,
                  animationDelay: piece.delay,
                  animationDuration: piece.duration,
                  background: piece.color,
                };
                return <span key={piece.id} className="confettiPiece" style={style} />;
              })}
            </div>
            <div className="winnerBanner">🏆 Team {winner} wins! Party time!</div>
          </>
        )}

        <div className="row controls">
          <label htmlFor="grade">Grade</label>
          <select
            id="grade"
            value={grade}
            onChange={(e) => setGrade(Number(e.target.value))}
            disabled={loading}
            className="input gradeSelect"
          >
            {[1, 2, 3, 4, 5].map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <button className="btn btn-primary" onClick={startGame} disabled={loading}>
            {loading ? "Loading..." : "Start / Restart"}
          </button>
        </div>

        <div className="row scoreRow">
          <span className="badge">Team A: {scoreA}</span>
          <span className="badge">Team B: {scoreB}</span>
          <span className="badge">Rope: {rope}</span>
        </div>

        <div className="arena">
          <div className="centerLine" />
          <div
            className={`teamSide teamLeft ${rope >= 0 ? "leanBack" : "leanForward"} ${lastPullTeam === "A" ? "pullingNow" : ""}`}
          >
            <CartoonKid side="left" />
            <CartoonKid side="left" />
          </div>
          <div
            className={`teamSide teamRight ${rope <= 0 ? "leanBack" : "leanForward"} ${lastPullTeam === "B" ? "pullingNow" : ""}`}
          >
            <CartoonKid side="right" />
            <CartoonKid side="right" />
          </div>
          <motion.div
            className="rope"
            animate={{ x: ropeX }}
            transition={{ type: "spring", stiffness: 230, damping: 20 }}
          />
        </div>

        {!questions.length && !loading && <p className="feedback">{message}</p>}

        {!!questions.length && (
          <>
            <h2>
              Question {Math.min(index + 1, questions.length)} / {questions.length}
            </h2>

            {!winner && (
              <p className="qText">
                {current
                  ? current.text
                  : "Question unavailable. Press Start / Restart."}
              </p>
            )}

            {winner && (
              <h2>{winner === "DRAW" ? "Match Draw 🤝" : `Team ${winner} Wins`}</h2>
            )}

            <p className="feedback">{message}</p>

            <div className="row">
              <div className="card teamCard">
                <h3>Team A</h3>
                <input
                  className="input"
                  value={answerA}
                  onChange={(e) => setAnswerA(e.target.value)}
                  disabled={!isPlaying || attemptedA}
                  placeholder={attemptedA ? "Attempt used" : "Enter answer"}
                />
                <button
                  className="btn btn-dark"
                  onClick={() => submitAnswer("A")}
                  disabled={!isPlaying || attemptedA}
                >
                  Submit A
                </button>
              </div>

              <div className="card teamCard">
                <h3>Team B</h3>
                <input
                  className="input"
                  value={answerB}
                  onChange={(e) => setAnswerB(e.target.value)}
                  disabled={!isPlaying || attemptedB}
                  placeholder={attemptedB ? "Attempt used" : "Enter answer"}
                />
                <button
                  className="btn btn-danger"
                  onClick={() => submitAnswer("B")}
                  disabled={!isPlaying || attemptedB}
                >
                  Submit B
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
