import { Link } from 'react-router-dom';
import { Identity } from '../components/Identity';
import { useAuth, getDashboardPath } from '../context/AuthContext';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';

// Entry points depend on the session. Verification stays public.
export function LandingPage() {
  const { user } = useAuth();
  return (
    <main className="entry">
      <Identity />
      <section className="entry-body">
        <div className="gate sa-reveal">
          <h2>SkillAssess</h2>
          <Link
            className="btn btn-terracotta w-100 py-3"
            to={user ? getDashboardPath(user.role) : '/login'}
          >
            {user ? 'Open dashboard' : 'Sign in'} <ArrowUpRight size={20} />
          </Link>
          {!user && (
            <Link className="btn btn-outline-stone w-100 py-3 mt-3" to="/register">
              Create account
            </Link>
          )}
          <footer>
            <Link to="/verify">
              <ShieldCheck size={19} /> Verify certificate
            </Link>
          </footer>
        </div>
      </section>
    </main>
  );
}
