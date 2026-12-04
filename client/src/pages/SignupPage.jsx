import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../features/auth/useAuth';
import {
  getPasswordRules,
  sanitizePasswordInput,
  validatePassword,
} from '../utils/passwordValidator';
import Input from '../components/Input';
import PasswordInput from '../components/PasswordInput';
import Button from '../components/Button';

export default function SignupPage() {
  const { signup, isSigningUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const err = validatePassword(password);
    if (err) {
      setPasswordError(err);
      return;
    }
    setPasswordError('');
    signup({ name, email, password });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-sm border border-slate-200 p-8">
        <h1 className="text-2xl font-bold text-slate-900">Create your account</h1>
        <p className="mt-1 text-sm text-slate-600">
          Store your career blocks once, assemble resumes in seconds.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <Input
            label="Full Name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter full name"
          />
          <Input
            label="Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter email"
          />
          <PasswordInput
            label="Password"
            value={password}
            error={passwordError}
            showRules
            rules={getPasswordRules(password)}
            onChange={(e) => {
              setPassword(sanitizePasswordInput(e.target.value));
              if (passwordError) setPasswordError('');
            }}
            placeholder="Enter password"
          />
          <Button type="submit" className="w-full" disabled={isSigningUp}>
            {isSigningUp ? 'Creating account...' : 'Create account'}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-slate-900 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
