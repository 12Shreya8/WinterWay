import React from 'react';
import { AuthenticationLayout } from '../components/auth/AuthenticationLayout';
import { LoginForm } from '../components/auth/LoginForm';
import { SignupForm } from '../components/auth/SignupForm';
import { ForgotPasswordForm } from '../components/auth/ForgotPasswordForm';

export const SignInPage: React.FC = () => (
  <AuthenticationLayout>
    <LoginForm />
  </AuthenticationLayout>
);

export const SignUpPage: React.FC = () => (
  <AuthenticationLayout>
    <SignupForm />
  </AuthenticationLayout>
);

export const ForgotPasswordPage: React.FC = () => (
  <AuthenticationLayout>
    <ForgotPasswordForm />
  </AuthenticationLayout>
);
