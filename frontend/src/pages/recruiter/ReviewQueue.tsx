import { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';

// Written answers wait for the test owner to confirm marks.
export function ReviewQueue() {
  const [rows, setRows] = useState<any[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    apiClient
      .get('/attempts/reviews/queue')
      .then((r) => setRows(r.data))
      .catch(() => setError('Could not load written answers.'));
  }, []);
  async function grade(event: React.FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const { feedback, ...points } = Object.fromEntries(new FormData(event.currentTarget));
    const marks = Object.fromEntries(Object.entries(points).map(([key, n]) => [key, Number(n)]));
    try {
      await apiClient.post('/attempts/' + id + '/review', { marks, feedback });
      setRows(rows.filter((r) => r.id !== id));
      setError('');
    } catch {
      setError('Check your marks and refresh before trying again.');
    }
  }
  return (
    <>
      {error && <p role="alert">{error}</p>}
      {rows.map((row) => (
        <details key={row.id} className="sa-card p-4 mb-3">
          <summary>
            Review • {row.assessment.title} / {row.candidate.fullName}
          </summary>
          <form onSubmit={(e) => grade(e, row.id)}>
            {row.answers
              .filter((x: any) => !['MCQ', 'SQL'].includes(x.question.type))
              .map((x: any) => (
                <section key={x.id} className="my-3">
                  <strong>{x.question.prompt}</strong>
                  <p>{x.textResponse || 'No answer'}</p>
                  <div>Reference • {x.question.correctAnswer}</div>
                  <small>Suggestion • {x.aiFeedback?.feedback || 'Read the answer manually'}</small>
                  <label className="d-block mt-2">
                    Marks out of {x.question.points}
                    <input
                      className="form-control"
                      type="number"
                      min={0}
                      max={x.question.points}
                      step=".5"
                      name={x.id}
                      required
                    />
                  </label>
                </section>
              ))}
            <label className="w-100">
              Feedback
              <textarea required className="form-control" name="feedback" />
            </label>
            <button className="btn btn-sage mt-2">Publish result</button>
          </form>
        </details>
      ))}
    </>
  );
}
