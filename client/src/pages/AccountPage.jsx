import { useEffect, useState } from 'react';
import { Link, useBlocker } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../features/auth/useAuth';
import {
  getPasswordRules,
  sanitizePasswordInput,
  validatePassword,
} from '../utils/passwordValidator';
import Input from '../components/Input';
import PasswordInput from '../components/PasswordInput';
import Button from '../components/Button';
import ConfirmDialog from '../components/ConfirmDialog';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AccountPage() {
  const { user, updateMe, isUpdatingMe, updatePassword, isUpdatingPassword } =
    useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [currentPasswordError, setCurrentPasswordError] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordError, setNewPasswordError] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [confirmError, setConfirmError] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
    }
  }, [user]);

  const savedName = (user?.name || '').trim();
  const savedEmail = (user?.email || '').trim().toLowerCase();
  const trimmedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  const profileChanged =
    Boolean(user) && (trimmedName !== savedName || normalizedEmail !== savedEmail);
  const profileValid =
    trimmedName.length > 0 && EMAIL_REGEX.test(normalizedEmail);

  const hasUnsaved =
    profileChanged || Boolean(currentPassword || newPassword || confirmPassword);

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasUnsaved && currentLocation.pathname !== nextLocation.pathname
  );

  useEffect(() => {
    if (!hasUnsaved) return;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasUnsaved]);

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    if (!profileChanged || !profileValid) return;
    setEmailError('');
    updateMe(
      { name: trimmedName, email: normalizedEmail },
      {
        onError: (err) => {
          const fieldErr = err.response?.data?.errors?.email;
          if (fieldErr) setEmailError(fieldErr);
        },
      }
    );
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    const curErr = !currentPassword ? 'Please enter your current password' : '';
    const newErr = !newPassword
      ? 'Please enter a new password'
      : validatePassword(newPassword);
    const confErr = !confirmPassword
      ? 'Please confirm your new password'
      : confirmPassword !== newPassword
      ? 'Passwords do not match'
      : '';

    setCurrentPasswordError(curErr);
    setNewPasswordError(newErr);
    setConfirmError(confErr);
    if (curErr || newErr || confErr) return;

    try {
      await updatePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setCurrentPasswordError('');
      setNewPassword('');
      setNewPasswordError('');
      setConfirmPassword('');
      setConfirmError('');
    } catch (err) {
      const errors = err.response?.data?.errors;
      if (errors?.currentPassword) {
        setCurrentPasswordError(errors.currentPassword);
      }
      if (errors?.newPassword) {
        setNewPasswordError(errors.newPassword);
      }
      if (!errors) {
        toast.error(err.response?.data?.message || 'Failed to update password');
      }
    }
  };

  return (
    <div className="max-w-[640px] mx-auto space-y-6">
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 mb-3"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to resumes
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">Account Settings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your login name, email, and password.
        </p>
      </div>

      <form
        onSubmit={handleProfileSubmit}
        className="bg-white rounded-xl border border-slate-200 p-6 space-y-4"
      >
        <h2 className="text-base font-semibold text-slate-900">
          Account Information
        </h2>
        <Input
          label="Full Name"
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
          error={emailError}
          onChange={(e) => {
            setEmail(e.target.value);
            if (emailError) setEmailError('');
          }}
          placeholder="Enter email"
        />
        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={!profileChanged || !profileValid || isUpdatingMe}
          >
            {isUpdatingMe && <Loader2 className="h-4 w-4 animate-spin" />}
            {isUpdatingMe ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>

      <form
        onSubmit={handlePasswordSubmit}
        noValidate
        className="bg-white rounded-xl border border-slate-200 p-6 space-y-4"
      >
        <h2 className="text-base font-semibold text-slate-900">
          Change Password
        </h2>
        <PasswordInput
          label="Current Password"
          value={currentPassword}
          error={currentPasswordError}
          onChange={(e) => {
            setCurrentPassword(e.target.value);
            if (currentPasswordError) setCurrentPasswordError('');
          }}
          placeholder="Enter current password"
        />
        <PasswordInput
          label="New Password"
          value={newPassword}
          error={newPasswordError}
          showRules
          rules={getPasswordRules(newPassword)}
          onChange={(e) => {
            setNewPassword(sanitizePasswordInput(e.target.value));
            if (newPasswordError) setNewPasswordError('');
          }}
          placeholder="Enter new password"
        />
        <PasswordInput
          label="Confirm New Password"
          value={confirmPassword}
          error={confirmError}
          onChange={(e) => {
            setConfirmPassword(sanitizePasswordInput(e.target.value));
            if (confirmError) setConfirmError('');
          }}
          placeholder="Confirm new password"
        />
        <div className="flex justify-end">
          <Button type="submit" disabled={isUpdatingPassword}>
            {isUpdatingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
            {isUpdatingPassword ? 'Updating...' : 'Update Password'}
          </Button>
        </div>
      </form>

      <ConfirmDialog
        isOpen={blocker.state === 'blocked'}
        onClose={() => blocker.reset()}
        onConfirm={() => blocker.proceed()}
        title="Discard changes?"
        message="You have unsaved changes in Account Settings. If you leave now, they will be lost."
        confirmLabel="Discard changes"
        variant="danger"
        defaultFocus="cancel"
      />
    </div>
  );
}
