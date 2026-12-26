import { useState, useEffect } from 'react';
import { apiClient } from '../api/client';

// Keep the preview editable until the administrator publishes.
export function Studio() {
  const [design, set] = useState<any>(),
    [msg, setMessage] = useState('');
  useEffect(() => {
    apiClient
      .get('/certificates/design')
      .then((r) => set(r.data))
      .catch(() => setMessage('Cannot load design'));
  }, []);
  if (!design) return <>{msg}</>;
  const labels: any = {
    issuer: 'Issuer',
    heading: 'Heading',
    statement: 'Award text',
    signer: 'Signatory',
    position: 'Designation',
    color: 'Ink',
    nameSize: 'Name size',
    days: 'Validity in days',
  };
  function update(k: string, v: any) {
    set({ ...design, [k]: v });
    setMessage('');
  }
  return (
    <details className="sa-card p-4 mb-4">
      <summary>Certificate design</summary>
      <div className="row g-4 mt-1">
        <div className="col-lg-5">
          {Object.keys(labels).map((k) => (
            <label className="form-label w-100" key={k}>
              {labels[k]}
              <input
                className="form-control w-100"
                type={k === 'color' ? 'color' : typeof design[k] === 'number' ? 'number' : 'text'}
                value={design[k]}
                onChange={(e) =>
                  update(k, typeof design[k] === 'number' ? +e.target.value : e.target.value)
                }
              />
            </label>
          ))}
          {['logo', 'signature'].map((k) => (
            <label className="form-label" key={k}>
              {k} (PNG up to 32 KB)
              <input
                type="file"
                accept="image/png"
                className="form-control"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (file.size > 32000 || file.type !== 'image/png') {
                    setMessage('Choose a smaller PNG');
                    return;
                  }
                  const reader = new FileReader();
                  reader.onload = () => update(k, reader.result);
                  reader.readAsDataURL(file);
                }}
              />
              {design[k] && (
                <button className="btn btn-sm" onClick={() => update(k, '')}>
                  Remove
                </button>
              )}
            </label>
          ))}
          <button
            className="btn btn-sage"
            onClick={async () => {
              try {
                await apiClient.patch('/certificates/design', design);
                setMessage('Published for new awards');
              } catch {
                setMessage('Check fields and image sizes');
              }
            }}
          >
            Publish
          </button>{' '}
          {msg}
        </div>
        <div className="col-lg-7">
          <div className="award-paper" style={{ color: design.color }}>
            {design.logo && <img src={design.logo} alt="Logo" />}
            <div>{design.issuer}</div>
            <h3>{design.heading}</h3>
            <i style={{ fontSize: design.nameSize }}>Recipient name</i>
            <p>{design.statement}</p>
            <b>Assessment title</b>
            <br />
            {design.signature && <img src={design.signature} alt="Signature" />}
            <div>{design.signer}</div>
            {design.position}
          </div>
        </div>
      </div>
    </details>
  );
}
