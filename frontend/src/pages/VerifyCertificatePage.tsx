import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Award, ShieldCheck, ArrowLeft, ShieldX, Clock } from 'lucide-react';
import { apiClient } from '../api/client';
import { BrandLogo } from '../components/BrandLogo';
import { certificateId } from '../fields';

interface RecordView {
  valid: boolean;
  isRevoked: boolean;
  certificateCode: string;
  candidateName: string;
  title: string;
  issuedAt: string;
  expiresAt?: string;
  organizationName?: string;
  competencyTier: string;
}
const date = (d: string) =>
  new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

// A printed award can be revoked later. Always ask the server for its current status.
export function VerifyCertificatePage() {
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const [id, setId] = useState(code);
  const [record, setRecord] = useState<RecordView>();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [retry, refresh] = useState(0);
  useEffect(() => {
    setRecord(undefined);
    setId(code);
    setError('');
    setLoading(false);
    if (!code) return;
    if (!certificateId.test(code)) {
      setError('Check the full ID printed below the signature.');
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    apiClient
      .get<RecordView>('/certificates/verify/' + encodeURIComponent(code), {
        signal: controller.signal,
        timeout: 10000,
      })
      .then((r) => {
        if (!controller.signal.aborted) setRecord(r.data);
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          setError(
            e.response?.status === 404
              ? 'No matching certificate. Check each character.'
              : 'Could not reach the registry. Please try again.',
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [code, retry]);
  const StateIcon = record?.valid ? ShieldCheck : record?.isRevoked ? ShieldX : Clock;
  return (
    <main className="registry">
      <style>{styles}</style>
      <header>
        <Link to="/">
          <BrandLogo />
        </Link>
        <Link to="/">
          <ArrowLeft size={16} /> Home
        </Link>
      </header>
      <section>
        <div className="lookup">
          <h1>
            Certificate
            <br />
            <em>verification</em>
          </h1>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const clean = id.trim().toUpperCase();
              if (!certificateId.test(clean)) {
                setError('Enter the complete SA- code from the certificate.');
                return;
              }
              if (code === clean) refresh((x) => x + 1);
              else navigate('/verify/' + clean);
            }}
          >
            <label htmlFor="award-id">Certificate ID</label>
            <input
              id="award-id"
              maxLength={64}
              placeholder="SA-…"
              value={id}
              required
              disabled={loading}
              onChange={(e) => {
                setId(e.target.value);
                setRecord(undefined);
                setError('');
              }}
            />
            {error && <p role="alert">{error}</p>}
            <button disabled={loading}>
              <ShieldCheck size={20} /> {loading ? 'Checking…' : 'Check status'}
            </button>
          </form>
        </div>
        <div className="proof" aria-live="polite">
          {record ? (
            <article>
              <div className={'seal ' + (record.valid ? '' : 'invalid')}>
                <StateIcon /> {record.valid ? 'Verified' : record.isRevoked ? 'Revoked' : 'Expired'}
              </div>
              <h2>{record.candidateName}</h2>
              <strong>{record.title}</strong>
              <dl>
                {[
                  ['Issuer', record.organizationName || 'SkillAssess'],
                  ['Standing', record.competencyTier],
                  ['Issued', date(record.issuedAt)],
                  ['Expires', record.expiresAt ? date(record.expiresAt) : 'No expiry recorded'],
                  ['ID', record.certificateCode],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ) : (
            <article className="example">
              <Award size={48} />
              <h2>Certificate of Achievement</h2>
              <span>Recipient name</span>
              <div className="signature">Authorised signature</div>
              <b>SA-2026-XXXXXXXX</b>
              <small>↑ Find your ID below the signature</small>
            </article>
          )}
        </div>
      </section>
    </main>
  );
}
const styles = `
.registry{background:#f7f3ec;color:#2a2521;min-height:100vh;padding:0 7%}
.registry header,.registry section{max-width:1200px;margin:auto;display:flex;align-items:center;justify-content:space-between;gap:6%}
.registry header{height:84px;border-bottom:1px solid #dbd2c6}
.registry a{color:#385a53;text-decoration:none;font-weight:600}
.registry section{min-height:calc(100vh - 84px);padding:54px 0}
.registry .lookup{width:40%}
.registry h1{font-size:clamp(42px,5vw,78px);line-height:1;letter-spacing:-.06em;margin:0 0 44px}
.registry em{font-family:Georgia,serif;color:#a75430;font-weight:400}
.registry label{font-weight:650}
.registry input,.registry button{display:block;border-radius:10px;padding:15px;width:100%;margin-top:12px;border:1px solid #c6b9ac}
.registry button{background:#385a53;color:white;font-weight:650;border:0}
.registry button:hover{background:#233e38}
.registry p{color:#9c372b;margin:12px 0}
.registry .proof{background:#2a2521;width:54%;padding:5%;border-radius:22px}
.registry article{background:#fffaf1;color:#385a53;text-align:center;padding:32px 8%;outline:4px double #b5673e;outline-offset:-12px;overflow-wrap:anywhere;box-shadow:0 14px 25px #0003}
.registry .example{transform:rotate(-2deg)}
.registry h2{font:bold clamp(25px,2.4vw,38px) Georgia,serif;margin:18px 0;color:#385a53}
.registry .example span,.registry .signature{font:italic 22px Georgia,serif}
.registry .signature{margin:54px auto 20px;padding-bottom:8px;border-bottom:1px solid #88735f;font-size:16px}
.registry .example b,.registry small{display:block;color:#974c29;margin:10px auto}
.registry .example b{font:600 16px monospace;background:#f4ddc9;padding:8px;width:fit-content}
.registry .seal{display:inline-flex;gap:8px;font-weight:bold}
.registry .invalid{color:#a43823}
.registry dl{margin-top:24px}
.registry dl div{display:flex;justify-content:space-between;gap:15px;border-top:1px solid #ded5c7;padding:9px 0;font-size:14px}
.registry dd{margin:0;text-align:right}
@media(max-width:800px){.registry section{display:block;padding:32px 0}.registry .lookup,.registry .proof{width:100%}.registry .proof{margin-top:32px}.registry h1{margin-bottom:26px}}
`;
