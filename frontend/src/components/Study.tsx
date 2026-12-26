import { useState } from 'react';
import { apiClient } from '../api/client';

// Explore a title and compare search algorithms without changing any grade.
export function Study({ admin = false }) {
  const [title, setTitle] = useState('Software developer'),
    [basics, setBasics] = useState(false),
    [data, setResult] = useState<any>(),
    [error, setError] = useState('');
  async function run() {
    try {
      setError('');
      setResult((await apiClient.post('/study', { title, basics })).data);
    } catch {
      setError('Check the Python service and trained model');
    }
  }
  return (
    <details className="sa-card p-4 mb-4">
      <summary>{admin ? 'Model evaluation' : 'Study planner'}</summary>
      <label className="form-label w-100 mt-3">
        Target job title
        <input
          className="form-control"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setResult(null);
          }}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={basics}
          onChange={(e) => {
            setBasics(e.target.checked);
            setResult(null);
          }}
        />{' '}
        Foundations completed
      </label>
      <button className="btn btn-sage ms-2" onClick={run}>
        Compare
      </button>
      {error}
      {data && (
        <div className="mt-3">
          <b>{data.family}</b>
          {Object.entries(data.plans).map(([k, v]: any) => (
            <div className="border-bottom py-2" key={k}>
              {k} · {v.path.join(' → ')} · {v.hours} h · {v.expanded} states
            </div>
          ))}
          {admin && (
            <>
              <h4 className="mt-4">Validation macro F1</h4>
              {Object.entries(data.metrics.scores).map(([k, v]: any) => (
                <div key={k}>
                  {k} · {v}
                  <div className="track">
                    <span style={{ width: v * 100 + '%' }} />
                  </div>
                </div>
              ))}
              <p>
                {data.metrics.winner} · {data.metrics.train} training / {data.metrics.validation}{' '}
                validation / {data.metrics.test} test · Test F1{' '}
                {data.metrics.metrics['macro avg']['f1-score'].toFixed(3)}
              </p>
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Actual / predicted</th>
                      {data.metrics.labels.map((s: string) => (
                        <th key={s}>{s}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.metrics.matrix.map((row: number[], i: number) => (
                      <tr key={i}>
                        <th>{data.metrics.labels[i]}</th>
                        {row.map((n, j) => (
                          <td key={j} className={i === j ? 'table-success' : ''}>
                            {n}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </details>
  );
}
