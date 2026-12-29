
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const API =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'http://localhost:4000/api/v1';

type Row = {
  id: string;
  exam: string;
  subject: string;
  submittedAt: string;
  score: number;
  totalMarks: number;
  percentage: number;
};

export default function StudentResults() {
  const router = useRouter();

  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadResults() {
      try {
        const response = await fetch(`${API}/students/me/results`, {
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
            data.message || 'Unable to load released results.',
          );
        }

        if (!cancelled) {
          setRows(data);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message || 'Unable to load results.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadResults();

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function downloadPdf(id: string) {
    setDownloading(id);
    setError('');

    try {
      const response = await fetch(
        `${API}/students/me/results/${id}/pdf`,
        {
          credentials: 'include',
          cache: 'no-store',
        },
      );

      if (response.status === 401) {
        router.replace('/');
        return;
      }

      if (!response.ok) {
        let message = 'Unable to download result slip.';

        try {
          const data = await response.json();
          message = data.message || message;
        } catch {
          // Keep the default error message.
        }

        throw new Error(message);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.download = 'IQA-result.pdf';

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err: any) {
      setError(err.message || 'PDF download failed.');
    } finally {
      setDownloading('');
    }
  }

  return (
    <main className="page">
      <section className="panel">
        <p className="eyebrow">STUDENT PORTAL</p>

        <h1>My examination results</h1>

        <p>
          Only results released by the school are displayed here.
        </p>

        {error && (
          <p role="alert" style={{ color: '#b42318' }}>
            {error}
          </p>
        )}

        {loading ? (
          <p>Loading your results...</p>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Examination</th>
                    <th>Subject</th>
                    <th>Score</th>
                    <th>Percentage</th>
                    <th>Date</th>
                    <th>Result slip</th>
                  </tr>
                </thead>

                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td>{row.exam}</td>
                      <td>{row.subject}</td>
                      <td>
                        {row.score}/{row.totalMarks}
                      </td>
                      <td>
                        {Number(row.percentage).toFixed(2)}%
                      </td>
                      <td>
                        {row.submittedAt
                          ? new Date(row.submittedAt).toLocaleDateString()
                          : ''}
                      </td>
                      <td>
                        <button
                          onClick={() => downloadPdf(row.id)}
                          disabled={downloading === row.id}
                        >
                          {downloading === row.id
                            ? 'Downloading...'
                            : 'Download PDF'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {!rows.length && !error && (
              <p>No released results are available yet.</p>
            )}
          </>
        )}

        <p style={{ marginTop: 20 }}>
          <a href="/student">Return to student portal</a>
        </p>
      </section>
    </main>
  );
}
