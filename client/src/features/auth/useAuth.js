import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authApi } from '../../api/authApi';

export function useAuth() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authApi.getMe,
    retry: false,
  });

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: (res) => {
      queryClient.setQueryData(['auth', 'me'], res);
      toast.success('Welcome back!');
      navigate('/');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Login failed');
    },
  });

  const signupMutation = useMutation({
    mutationFn: authApi.signup,
    onSuccess: () => {
      queryClient.setQueryData(['auth', 'me'], null);
      toast.success('Account created! Please sign in.');
      navigate('/login');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Signup failed');
    },
  });

  const googleAuthMutation = useMutation({
    mutationFn: authApi.googleAuth,
    onSuccess: (res) => {
      queryClient.setQueryData(['auth', 'me'], res);
      toast.success('Signed in with Google!');
      navigate('/');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Google sign-in failed');
    },
  });

  const logoutMutation = useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => {
      queryClient.setQueryData(['auth', 'me'], null);
      queryClient.clear();
      navigate('/login');
      toast.success('Logged out');
    },
  });

  const updateMeMutation = useMutation({
    mutationFn: authApi.updateMe,
    onSuccess: (res) => {
      queryClient.setQueryData(['auth', 'me'], res);
      toast.success('Account updated');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to update account');
    },
  });

  const updatePasswordMutation = useMutation({
    mutationFn: authApi.updatePassword,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
      toast.success(res?.message || 'Password updated');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to update password');
    },
  });

  return {
    user: data?.user || null,
    isLoading,
    login: loginMutation.mutate,
    isLoggingIn: loginMutation.isPending,
    signup: signupMutation.mutate,
    isSigningUp: signupMutation.isPending,
    googleAuth: googleAuthMutation.mutate,
    isGoogleAuthing: googleAuthMutation.isPending,
    logout: logoutMutation.mutate,
    updateMe: updateMeMutation.mutate,
    isUpdatingMe: updateMeMutation.isPending,
    updatePassword: updatePasswordMutation.mutateAsync,
    isUpdatingPassword: updatePasswordMutation.isPending,
  };
}
