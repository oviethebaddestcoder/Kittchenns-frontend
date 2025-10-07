"use client"

import { useGoogleLogin } from '@react-oauth/google';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';

interface GoogleSignInButtonProps {
  mode?: 'signin' | 'signup';
}

export function GoogleSignInButton({ mode = 'signin' }: GoogleSignInButtonProps) {
  const router = useRouter();
  const { toast } = useToast();

  const handleGoogleAuth = useGoogleLogin({
    flow: 'auth-code',
    onSuccess: async (codeResponse) => {
      console.log('🔐 Google auth code received:', codeResponse);
      
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/google`,
          {
            method: 'POST',
            headers: { 
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              code: codeResponse.code,
            }),
          }
        );

        const data = await response.json();
        console.log('📥 Backend response:', data);

        if (response.ok && data.success) {
          // ✅ FIX: Use consistent token key
          if (data.data?.token) {
            localStorage.setItem('auth_token', data.data.token); // Changed from 'token' to 'auth_token'
            console.log('✅ Token stored successfully as "auth_token"');
          }

          toast({
            title: data.data.user.isNewUser ? 'Account created!' : 'Welcome back!',
            description: data.message,
          });

          // ✅ FIX: Use window.location for immediate redirect
          setTimeout(() => {
            if (data.data.user.role === 'admin') {
              window.location.href = '/admin'; // Changed from router.push
            } else {
              window.location.href = '/dashboard'; // Changed from router.push
            }
          }, 1000);
        } else {
          toast({
            title: 'Authentication failed',
            description: data.message || 'Failed to sign in with Google',
            variant: 'destructive',
          });
        }
      } catch (error) {
        console.error('❌ Google sign-in error:', error);
        toast({
          title: 'Connection error',
          description: 'Could not connect to server. Please try again.',
          variant: 'destructive',
        });
      }
    },
    onError: (error) => {
      console.error('❌ Google OAuth error:', error);
      toast({
        title: 'Google sign-in failed',
        description: 'Failed to authenticate with Google',
        variant: 'destructive',
      });
    },
  });

  return (
    <Button
      type="button"
      variant="outline"
      className="w-full"
      onClick={() => handleGoogleAuth()}
    >
      <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
      {mode === 'signup' ? 'Sign up with Google' : 'Continue with Google'}
    </Button>
  );
}