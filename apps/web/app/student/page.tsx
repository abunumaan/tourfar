
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const API =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'http://localhost:4000/api/v1';

type Exam = {
  id: string;
  title: string;
  instructions?: string;
  durationMinutes: number;
  totalMarks: number;
  startsAt: string;
  endsAt: string;
  status: string;
  subject?: {
    name: string;
    code: string;
  };
  schoolClass?: {
    name: string;
  };
  _count?: {
    questions: number;
  };
};

export default function StudentPortal() {
  const router = useRouter();

  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadExams() {
      try {
        const response = await fetch(`${API}/exams`, {
          credentials: 'include',
          cache: 'no-store',
        });

        if (response.status === 401) {
          router.replace('/');
          return;
        }

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || 'Unable to load examinations.',
          );
        }

        if (!cancelled) {
          setExams(data);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message || 'Unable to connect to the examination service.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadExams();

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function logout() {
    setLoggingOut(true);

    try {
      await fetch(`${API}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // Continue to the login page even if the API is unavailable.
    } finally {
      router.replace('/');
      router.refresh();
    }
  }

  function formatDate(value: string) {
    return new Date(value).toLocaleString('en-NG', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }

  return (
    <main className="shell">
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <p className="eyebrow">INTELLIGENCE QUOTIENT ACADEMY</p>
          <h1>Student Portal</h1>
          <p>Welcome to your examination dashboard.</p>
        </div>

        <button
          onClick={logout}
          disabled={loggingOut}
          style={buttonStyle}
        >
          {loggingOut ? 'Signing out...' : 'Logout'}
        </button>
      </header>

      <section className="panel" style={{ marginTop: 24 }}>
        <h2>My examinations</h2>
        <p>
          Examinations assigned to your class and published by the school
          appear here.
        </p>

        {error && (
          <p role="alert" style={{ color: '#b42318' }}>
            {error}
          </p>
        )}

        {loading ? (
          <p>Loading examinations...</p>
        ) : exams.length === 0 && !error ? (
          <p>No published examinations are currently available.</p>
        ) : (
          <div className="tiles">
            {exams.map((exam) => (
              <article className="tile" key={exam.id}>
                <h3>{exam.title}</h3>

                <p>
                  <b>Subject:</b> {exam.subject?.name || 'Not specified'}
                </p>

                <p>
                  <b>Class:</b> {exam.schoolClass?.name || 'Not specified'}
                </p>

                <p>
                  <b>Duration:</b> {exam.durationMinutes} minutes
                </p>

                <p>
                  <b>Total marks:</b> {exam.totalMarks}
                </p>

                <p>
                  <b>Questions:</b> {exam._count?.questions ?? '—'}
                </p>

                <p>
                  <b>Starts:</b> {formatDate(exam.startsAt)}
                </p>

                <p>
                  <b>Ends:</b> {formatDate(exam.endsAt)}
                </p>

                {exam.instructions && (
                  <p>
                    <b>Instructions:</b> {exam.instructions}
                  </p>
                )}

                <a
                  href={`/student/exam/${exam.id}`}
                  style={{
                    display: 'inline-block',
                    marginTop: 12,
                    padding: '10px 16px',
                    borderRadius: 8,
                    background: '#176b45',
                    color: '#fff',
                    textDecoration: 'none',
                  }}
                >
                  Open examination
                </a>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="panel" style={{ marginTop: 20 }}>
        <h2>My results</h2>
        <p>
          View examination results that have been officially released
          by the school.
        </p>

        <a href="/student/results">View my examination results</a>
      </section>
    </main>
  );
}

const buttonStyle: React.CSSProperties = {
  background: '#a52a2a',
  color: '#fff',
  padding: '10px 18px',
  border: 0,
  borderRadius: 8,
  cursor: 'pointer',
};
