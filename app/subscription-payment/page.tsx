'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle, XCircle, Loader2, AlertCircle } from 'lucide-react';

interface SubscriptionData {
  id: string;
  package_id: string;
  location: string;
  status: string;
  starts_at: string;
  expires_at: string;
  price_paid: number;
  packages: {
    display_name: string;
    description: string;
    slots: number;
  };
}

interface VerificationResponse {
  success: boolean;
  message: string;
  data?: SubscriptionData;
}

export default function SubscriptionPaymentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [status, setStatus] = useState<'verifying' | 'success' | 'failed' | 'cancelled'>('verifying');
  const [message, setMessage] = useState('Verifying your payment...');
  const [subscriptionData, setSubscriptionData] = useState<SubscriptionData | null>(null);
  const [countdown, setCountdown] = useState(8);
  const [isRedirecting, setIsRedirecting] = useState(false);

  const paymentStatus = searchParams.get('payment');
  const reference = searchParams.get('reference');

  useEffect(() => {
    // Prevent multiple verification attempts
    let isMounted = true;

    const verifyPayment = async () => {
      // Check if payment was cancelled
      if (paymentStatus === 'cancelled') {
        if (isMounted) {
          setStatus('cancelled');
          setMessage('Payment was cancelled. You can try again anytime.');
        }
        return;
      }

      // Check if we have a reference
      if (!reference) {
        if (isMounted) {
          setStatus('failed');
          setMessage('Invalid payment reference. Please contact support.');
        }
        return;
      }

      try {
        // Call the backend verification endpoint directly
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/subscriptions/webhook/subscription`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ reference }),
        });

        if (!isMounted) return;

        const result: VerificationResponse = await response.json();

        if (response.ok && result.success && result.data) {
          setStatus('success');
          setMessage('Your subscription has been activated successfully!');
          setSubscriptionData(result.data);
        } else {
          setStatus('failed');
          setMessage(result.message || 'Payment verification failed. Please contact support.');
        }
      } catch (error) {
        console.error('Verification error:', error);
        if (isMounted) {
          setStatus('failed');
          setMessage('Unable to verify payment. Please check your internet connection or contact support.');
        }
      }
    };

    verifyPayment();

    return () => {
      isMounted = false;
    };
  }, [paymentStatus, reference]);

  // Countdown and redirect on success
  useEffect(() => {
    if (status === 'success' && countdown > 0 && !isRedirecting) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }

    if (status === 'success' && countdown === 0 && !isRedirecting) {
      setIsRedirecting(true);
      router.push('/dashboard');
    }
  }, [status, countdown, router, isRedirecting]);

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return dateString;
    }
  };

  const formatPrice = (price: number) => {
    try {
      return new Intl.NumberFormat('en-NG', {
        style: 'currency',
        currency: 'NGN',
      }).format(price);
    } catch {
      return `₦${price.toLocaleString()}`;
    }
  };

  const formatLocation = (location: string) => {
    return location
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const handleRedirect = (path: string) => {
    if (!isRedirecting) {
      setIsRedirecting(true);
      router.push(path);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-2xl shadow-xl p-8 transform transition-all duration-300">
          {/* Status Icon */}
          <div className="flex justify-center mb-6">
            {status === 'verifying' && (
              <div className="relative">
                <Loader2 className="w-20 h-20 text-blue-600 animate-spin" />
                <div className="absolute inset-0 w-20 h-20 rounded-full border-4 border-blue-100"></div>
              </div>
            )}
            {status === 'success' && (
              <div className="relative">
                <div className="absolute inset-0 w-20 h-20 rounded-full bg-green-100 animate-ping opacity-75"></div>
                <CheckCircle className="w-20 h-20 text-green-600 relative z-10" />
              </div>
            )}
            {status === 'failed' && (
              <div className="relative">
                <div className="absolute inset-0 w-20 h-20 rounded-full bg-red-100"></div>
                <XCircle className="w-20 h-20 text-red-600 relative z-10" />
              </div>
            )}
            {status === 'cancelled' && (
              <div className="relative">
                <div className="absolute inset-0 w-20 h-20 rounded-full bg-yellow-100"></div>
                <AlertCircle className="w-20 h-20 text-yellow-600 relative z-10" />
              </div>
            )}
          </div>

          {/* Status Message */}
          <h1 className="text-2xl font-bold text-center mb-3 text-gray-800">
            {status === 'verifying' && 'Processing Payment'}
            {status === 'success' && 'Payment Successful!'}
            {status === 'failed' && 'Payment Failed'}
            {status === 'cancelled' && 'Payment Cancelled'}
          </h1>

          <p className="text-center text-gray-600 mb-6 text-sm leading-relaxed">
            {message}
          </p>

          {/* Subscription Details (on success) */}
          {status === 'success' && subscriptionData && (
            <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6 mb-6 space-y-4 border border-gray-200">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3 pb-2 border-b border-gray-300">
                Subscription Details
              </h2>
              
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <span className="text-sm text-gray-600">Package</span>
                  <span className="font-semibold text-gray-900 text-right">
                    {subscriptionData.packages.display_name}
                  </span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Amount Paid</span>
                  <span className="font-bold text-green-700 text-lg">
                    {formatPrice(subscriptionData.price_paid)}
                  </span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Items per Cycle</span>
                  <span className="font-semibold text-gray-900">
                    {subscriptionData.packages.slots} {subscriptionData.packages.slots === 1 ? 'item' : 'items'}
                  </span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Location</span>
                  <span className="font-semibold text-gray-900">
                    {formatLocation(subscriptionData.location)}
                  </span>
                </div>
                
                <div className="flex justify-between items-center pt-3 border-t border-gray-300">
                  <span className="text-sm text-gray-600">Valid Until</span>
                  <span className="font-semibold text-blue-700">
                    {formatDate(subscriptionData.expires_at)}
                  </span>
                </div>
              </div>

              {reference && (
                <div className="pt-3 mt-3 border-t border-gray-300">
                  <span className="text-xs text-gray-500 block mb-2 font-medium">
                    Payment Reference
                  </span>
                  <div className="bg-white px-3 py-2 rounded border border-gray-200">
                    <span className="text-xs font-mono text-gray-700 break-all">
                      {reference}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Auto-redirect countdown */}
          {status === 'success' && countdown > 0 && !isRedirecting && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
              <p className="text-center text-sm text-blue-800">
                <span className="font-semibold">Redirecting in {countdown}s...</span>
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-3">
            {status === 'success' && (
              <>
                <button
                  onClick={() => handleRedirect('/dashboard')}
                  disabled={isRedirecting}
                  className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3.5 rounded-lg font-semibold hover:from-blue-700 hover:to-blue-800 transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isRedirecting ? 'Redirecting...' : 'Go to Dashboard'}
                </button>
                <button
                  onClick={() => handleRedirect('/orders/create')}
                  disabled={isRedirecting}
                  className="w-full bg-gradient-to-r from-green-600 to-green-700 text-white py-3.5 rounded-lg font-semibold hover:from-green-700 hover:to-green-800 transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Create Your First Order
                </button>
              </>
            )}

            {status === 'failed' && (
              <>
                <button
                  onClick={() => handleRedirect('/subscriptions')}
                  disabled={isRedirecting}
                  className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3.5 rounded-lg font-semibold hover:from-blue-700 hover:to-blue-800 transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Try Again
                </button>
                <button
                  onClick={() => handleRedirect('/support')}
                  disabled={isRedirecting}
                  className="w-full bg-gray-200 text-gray-700 py-3.5 rounded-lg font-semibold hover:bg-gray-300 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Contact Support
                </button>
              </>
            )}

            {status === 'cancelled' && (
              <button
                onClick={() => handleRedirect('/subscriptions')}
                disabled={isRedirecting}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3.5 rounded-lg font-semibold hover:from-blue-700 hover:to-blue-800 transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Back to Subscriptions
              </button>
            )}
          </div>

          {/* Loading indicator during redirect */}
          {isRedirecting && (
            <div className="mt-4 flex items-center justify-center gap-2 text-sm text-gray-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Redirecting...</span>
            </div>
          )}
        </div>

        {/* Additional info */}
        {status === 'success' && (
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              A confirmation email has been sent to your inbox
            </p>
          </div>
        )}
      </div>
    </div>
  );
}