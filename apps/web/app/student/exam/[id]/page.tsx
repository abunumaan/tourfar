
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';

const API =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'http://localhost:4000/api/v1';

export default function ExamRunner() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [data, setData] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [finished, setFinished] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    let cancelled = false;

    async function loadExam() {
      try {
        const response = await fetch(`${API}/exams/${id}`, {
          credentials: 'include',
          cache: 'no-store',
        });

        const exam = await response.json();

        if (response.status === 401) {
          router.replace('/');
          return;
        }

        if (!response.ok) {
          throw new Error(exam.message || 'Could not load examination');
        }

        const attemptResponse = await fetch(
          `${API}/exams/${id}/attempts`,
          {
            method: 'POST',
            credentials: 'include',
          },
        );

        const attempt = await attemptResponse.json();

        if (!attemptResponse.ok) {
          throw new Error(
            attempt.message || 'Could not start examination',
          );
        }

        const attemptResponseFull = await fetch(
          `${API}/attempts/${attempt.id}`,
          {
            credentials: 'include',
            cache: 'no-store',
          },
        );

        const full = await attemptResponseFull.json();

        if (!attemptResponseFull.ok) {
          throw new Error(
            full.message || 'Could not load examination attempt',
          );
        }

        if (cancelled) return;

        setData({ ...exam, attempt: full });

        const restored: Record<string, any> = {};

        for (const answer of full.answers || []) {
          restored[answer.questionId] = answer.answer;
        }

        setAnswers(restored);

        setRemaining(
          Math.max(
            0,
            Math.floor(
              (new Date(full.deadline).getTime() - Date.now()) / 1000,
            ),
          ),
        );

        if (full.status !== 'IN_PROGRESS') {
          setFinished(true);
          setMessage('This examination attempt has already been submitted.');
        }
      } catch (error: any) {
        if (!cancelled) {
          setMessage(error.message || 'Unable to load examination');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadExam();

    return () => {
      cancelled = true;
    };
  }, [id, router]);

  const questions = useMemo(() => {
    const items = [...(data?.questions || [])];

    if (data?.shuffleQuestions) {
      items.sort(
        (a: any, b: any) =>
          hash(a.questionId) - hash(b.questionId),
      );
    }

    return items;
  }, [data]);

  const current = questions[index];

  useEffect(() => {
    if (!data || finished) return;

    const timer = setInterval(() => {
      const deadline = new Date(data.attempt.deadline).getTime();

      setRemaining(
        Math.max(0, Math.floor((deadline - Date.now()) / 1000)),
      );
    }, 1000);

    return () => clearInterval(timer);
  }, [data, finished]);

  useEffect(() => {
    if (data && !finished && remaining === 0) {
      submit(true);
    }
  }, [remaining, data, finished]);

  async function save(questionId: string, value: any) {
    setAnswers((previous) => ({
      ...previous,
      [questionId]: value,
    }));

    setSaving(true);

    try {
      const response = await fetch(
        `${API}/attempts/${data.attempt.id}/answers/${questionId}`,
        {
          method: 'PUT',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ answer: value }),
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Answer could not be saved');
      }

      setMessage('All changes saved');
    } catch (error: any) {
      setMessage(`Save error: ${error.message}`);
    } finally {
      setSaving(false);
    }
  }

  async function submit(auto = false) {
    if (!data || finished) return;

    if (
      !auto &&
      !confirm('Submit your examination now? You cannot change answers after submission.')
    ) {
      return;
    }

    setFinished(true);

    try {
      const response = await fetch(
        `${API}/attempts/${data.attempt.id}/submit`,
        {
          method: 'POST',
          credentials: 'include',
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Submission failed');
      }

      setMessage(
        `Examination submitted. Score: ${result.score} / ${data.totalMarks}`,
      );
    } catch (error: any) {
      setFinished(false);
      setMessage(error.message);
    }
  }

  if (loading) {
    return <main className="shell">Loading examination...</main>;
  }

  if (!data) {
    return (
      <main className="shell">
        <h1>Examination</h1>
        <p role="alert">{message}</p>
        <a href="/student">Return to student portal</a>
      </main>
    );
  }

  if (finished) {
    return (
      <main className="shell">
        <h1>Examination submitted</h1>
        <p>{message || 'Your attempt has been submitted.'}</p>
        <a href="/student">Return to student portal</a>
      </main>
    );
  }

  const options = Array.isArray(current?.question?.options)
    ? current.question.options
    : [];

  const selectedAnswer = answers[current?.questionId];

  const time =
    `${Math.floor(remaining / 60).toString().padStart(2, '0')}:` +
    `${(remaining % 60).toString().padStart(2, '0')}`;

  return (
    <main className="shell">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: 12,
          alignItems: 'center',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <small>IQA · EXAMINATION</small>
          <h1 style={{ fontSize: 30 }}>{data.title}</h1>
          <p>{data.subject?.name}</p>
        </div>

        <div
          style={{
            fontSize: 24,
            fontWeight: 700,
            color: remaining < 300 ? '#b42318' : '#176b45',
          }}
        >
          Time: {time}
        </div>
      </div>

      <p>
        {saving
          ? 'Saving answer...'
          : message || 'Your answers are saved automatically.'}
      </p>

      <section className="tile">
        <p>
          <b>
            Question {index + 1} of {questions.length}
          </b>{' '}
          · {current?.marks} mark(s)
        </p>

        <h2 style={{ fontSize: 22, lineHeight: 1.5 }}>
          {current?.question?.prompt}
        </h2>

        {options.map((option: any, i: number) => {
          const key =
            typeof option === 'string'
              ? option
              : option.value ??
                option.label ??
                String.fromCharCode(65 + i);

          const label =
            typeof option === 'string'
              ? option
              : option.label ?? option.text ?? option.value;

          return (
            <label
              key={i}
              style={{
                display: 'flex',
                gap: 10,
                padding: 12,
                border: '1px solid #dce8df',
                borderRadius: 8,
                margin: '10px 0',
                cursor: 'pointer',
              }}
            >
              <input
                type="radio"
                name={current.questionId}
                checked={selectedAnswer === key}
                onChange={() => save(current.questionId, key)}
              />
              {String.fromCharCode(65 + i)}. {label}
            </label>
          );
        })}
      </section>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: 8,
          marginTop: 18,
        }}
      >
        <button
          style={btn}
          disabled={index === 0}
          onClick={() => setIndex(index - 1)}
        >
          Previous
        </button>

        <button
          style={btn}
          disabled={index === questions.length - 1}
          onClick={() => setIndex(index + 1)}
        >
          Next
        </button>
      </div>

      <section className="tile" style={{ marginTop: 18 }}>
        <b>Question navigation</b>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            marginTop: 12,
          }}
        >
          {questions.map((question: any, i: number) => (
            <button
              key={question.questionId}
              onClick={() => setIndex(i)}
              style={{
                ...btn,
                background:
                  i === index
                    ? '#123c2a'
                    : answers[question.questionId]
                      ? '#176b45'
                      : '#e9efeb',
                color:
                  i === index || answers[question.questionId]
                    ? 'white'
                    : '#17251d',
              }}
            >
              {i + 1}
            </button>
          ))}
        </div>

        <p>
          {Object.keys(answers).length} of {questions.length} answered
        </p>
      </section>

      <button
        style={{
          ...btn,
          background: '#a52a2a',
          marginTop: 18,
        }}
        onClick={() => submit(false)}
      >
        Submit examination
      </button>
    </main>
  );
}

function hash(value: string) {
  let result = 0;

  for (let i = 0; i < value.length; i++) {
    result = (result * 31 + value.charCodeAt(i)) | 0;
  }

  return result;
}

const btn: any = {
  background: '#176b45',
  color: 'white',
  padding: '10px 16px',
  border: 0,
  borderRadius: 8,
  cursor: 'pointer',
};
