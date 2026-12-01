// Login page with Firebase email/password auth.
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/Toast';
import { Button } from '@/components/Button';
import { LogoIcon } from '@/components/Icons';
import { validateEmail } from '@/utils/validation';
import { isFirebaseConfigured } from '@/services/firebase';

export function LoginPage() {
  const { login } = useAuth();
  const { show } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const newErrors: typeof errors = {};
    const emailError = validateEmail(email);
    if (emailError) newErrors.email = emailError;
    if (!password) newErrors.password = 'Password is required.';
    setErrors(newErrors);
    if (Object.keys(newErrors).length) return;

    setLoading(true);
    try {
      await login(email.trim(), password);
      show('Welcome back!', 'success');
      navigate('/dashboard');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed.';
      show(_friendlyAuthError(message), 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center gap-2 mb-6">
              <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-navy-600 text-white">
                <LogoIcon size={24} />
              </div>
              <span className="text-xl font-bold text-navy-700">MedAccess</span>
            </Link>
            <h1 className="text-2xl font-bold text-navy-700">Welcome Back</h1>
            <p className="text-sm text-gray-500 mt-1">
              Sign in to your MedAccess account
            </p>
          </div>

          {!isFirebaseConfigured && (
            <div className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-800">
              Firebase is not configured. Add your Firebase credentials to
              <code className="mx-1 px-1 bg-amber-100 rounded">.env</code>
              to enable authentication.
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-navy-300 focus:border-navy-400 text-sm"
                  placeholder="you@example.com"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-red-600">{errors.email}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-navy-300 focus:border-navy-400 text-sm"
                  placeholder="Enter your password"
                />
                {errors.password && (
                  <p className="mt-1 text-xs text-red-600">{errors.password}</p>
                )}
              </div>

              <Button type="submit" loading={loading} className="w-full" size="lg">
                Sign In
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-gray-500">
              Don&apos;t have an account?{' '}
              <Link to="/signup" className="text-navy-600 font-medium hover:text-navy-700">
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function _friendlyAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid-credential') || lower.includes('wrong-password'))
    return 'Invalid email or password.';
  if (lower.includes('user-not-found'))
    return 'No account found with this email.';
  if (lower.includes('too-many-requests'))
    return 'Too many attempts. Please try again later.';
  if (lower.includes('not configured'))
    return 'Authentication is not configured. Please set up Firebase.';
  return message;
}
