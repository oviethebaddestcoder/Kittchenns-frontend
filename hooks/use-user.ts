// hooks/use-user.ts
import { useState, useEffect, useCallback, useRef } from 'react';
import { auth } from '@/lib/auth';
import { useToast } from './use-toast';

interface Subscription {
    id: string;
    status: string;
    packageName: string;
    displayName: string;
    totalSlots: number;
    slotsUsed: number;
    slotsRemaining: number | null;
    maxQuantityPerItem: number;
    pricePaid: string;
    location: string;
    startsAt: string;
    expiresAt: string;
    paymentReference: string;
    createdAt: string;
    daysUntilExpiry: number;
    isExpiringSoon: boolean;
    isExpired: boolean;
}

interface User {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone: string;
    location: string;
    emailVerified: boolean;
    createdAt: string;
    name?: string;
    subscription: Subscription | null;
}

interface UserDataHook {
    user: User | null;
    isLoggedIn: boolean;
    isLoading: boolean;
    error: string | null;
    subscription: Subscription | null;
    refetch: () => Promise<void>;
    refetchSubscription: () => Promise<void>;
    logout: () => void;
}

// Cache structure
interface UserCache {
    user: User;
    subscription: Subscription | null;
    timestamp: number;
}

const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes in milliseconds

// Global cache to share across components
let globalUserCache: UserCache | null = null;

export const useUserData = (): UserDataHook => {
    const [user, setUser] = useState<User | null>(null);
    const [subscription, setSubscription] = useState<Subscription | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const { addToast } = useToast();

    // Check login status on mount and when storage changes
    useEffect(() => {
        const checkLoginStatus = () => {
            const loggedIn = auth.isAuthenticated();
            setIsLoggedIn(loggedIn);
        };

        checkLoginStatus();

        // Listen for storage changes (multi-tab sync)
        window.addEventListener('storage', checkLoginStatus);
        window.addEventListener('focus', checkLoginStatus);

        return () => {
            window.removeEventListener('storage', checkLoginStatus);
            window.removeEventListener('focus', checkLoginStatus);
        };
    }, []);

    const clearCache = useCallback(() => {
        globalUserCache = null;
    }, []);

    const logout = useCallback(() => {
        // Clear all storage
        auth.removeToken();
        document.cookie = 'auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
        
        clearCache();
        setUser(null);
        setSubscription(null);
        setError(null);
        setIsLoggedIn(false);
    }, [clearCache]);

    const createMockUserFromToken = useCallback((): User | null => {
        const token = auth.getToken();
        
        if (!token) {
            return null;
        }

        // Return a minimal mock user object
        // You can customize this based on what your pages need
        return {
            id: 'user-id',
            email: 'user@example.com',
            firstName: 'User',
            lastName: '',
            phone: '',
            location: '',
            emailVerified: true,
            createdAt: new Date().toISOString(),
            name: 'User',
            subscription: null
        };
    }, []);

    const fetchUserData = useCallback(async (isRetry = false): Promise<void> => {
        if (!isLoggedIn) {
            setUser(null);
            setSubscription(null);
            setIsLoading(false);
            setError(null);
            return;
        }

        // Check cache first
        if (!isRetry && globalUserCache) {
            const now = Date.now();
            const cacheAge = now - globalUserCache.timestamp;

            if (cacheAge < CACHE_DURATION) {
                setUser(globalUserCache.user);
                setSubscription(globalUserCache.subscription);
                setIsLoading(false);
                setError(null);
                return;
            } else {
                clearCache();
            }
        }

        setIsLoading(true);
        if (!isRetry) {
            setError(null);
        }

        try {
            const token = auth.getToken();

            if (!token) {
                throw new Error('No authentication token found');
            }

            // Create mock user without API calls
            const mockUser = createMockUserFromToken();

            if (mockUser) {
                setUser(mockUser);
                setSubscription(null);
                setError(null);

                // Update cache
                globalUserCache = {
                    user: mockUser,
                    subscription: null,
                    timestamp: Date.now()
                };
            } else {
                throw new Error('Failed to create user session');
            }
        } catch (error) {
            console.error("Error loading user session:", error);

            const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
            setError(errorMessage);

            if (errorMessage.includes('No authentication token')) {
                logout();
            }
        } finally {
            setIsLoading(false);
        }
    }, [isLoggedIn, logout, clearCache, createMockUserFromToken]);

    const refetchSubscription = useCallback(async (): Promise<void> => {
        // No-op: doesn't call API anymore
        console.log('Subscription refetch skipped (no API calls)');
    }, []);

    const refetch = useCallback(async (): Promise<void> => {
        clearCache();
        await fetchUserData();
    }, [fetchUserData, clearCache]);

    useEffect(() => {
        fetchUserData();
    }, [fetchUserData]);

    // Effect to handle logout when isLoggedIn becomes false
    useEffect(() => {
        if (!isLoggedIn) {
            setUser(null);
            setSubscription(null);
            setError(null);
        }
    }, [isLoggedIn]);

    return {
        user,
        isLoggedIn,
        loading: isLoading,
        isLoading,
        error,
        subscription,
        refetch,
        refetchSubscription,
        logout
    };
};

// Export cache management functions for manual control
export const userCache = {
    clear: () => { globalUserCache = null; },
    get: () => globalUserCache,
    isValid: () => {
        if (!globalUserCache) return false;
        return (Date.now() - globalUserCache.timestamp) < CACHE_DURATION;
    }
};