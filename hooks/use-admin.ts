// hooks/useAdminData.ts
import { useState, useEffect, useCallback, useRef } from 'react';
import useCrypto from './use-crypto';
import { useToast } from './use-toast';

interface Admin {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone: string;
    role: string;
    emailVerified: boolean;
    createdAt: string;
}

interface AdminDataHook {
    admin: Admin | null;
    token: string | null;
    isLoggedIn: boolean;
    loading: boolean;
    error: string | null;
    refetch: () => Promise<void>;
    logout: () => void;
    refreshAuth: () => Promise<void>;
}

interface AdminCache {
    admin: Admin;
    token: string;
    timestamp: number;
}

const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes
const RETRY_INTERVAL = 60 * 1000; // 1 minute

let globalAdminCache: AdminCache | null = null;

export const useAdminData = (): AdminDataHook => {
    const [admin, setAdmin] = useState<Admin | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const { addToast } = useToast();
    const isMountedRef = useRef(true);

    // Helper function to get token from any storage method
    const getStoredToken = useCallback((): string | null => {
        // Check localStorage first (from main login)
        const localToken = localStorage.getItem('auth_token');
        if (localToken) return localToken;

        // Check useCrypto storage
        const cryptoToken = useCrypto.getToken();
        if (cryptoToken) return cryptoToken;

        return null;
    }, []);

    // Helper function to verify token with backend
    const verifyTokenWithBackend = useCallback(async (authToken: string): Promise<Admin | null> => {
        try {
            const response = await fetch(
                `${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/me`,
                {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${authToken}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();
                
                if (data.success && data.data) {
                    // Check if user is admin
                    if (data.data.role === 'admin') {
                        return data.data;
                    } else {
                        console.log('User is not an admin');
                        return null;
                    }
                }
            }
            
            return null;
        } catch (error) {
            console.error('Token verification error:', error);
            return null;
        }
    }, []);

    // Check if user is admin (improved version)
    const checkAdminLogin = useCallback(async (): Promise<{ isAdmin: boolean; admin: Admin | null; token: string | null }> => {
        try {
            // First, try to get token from any storage
            const storedToken = getStoredToken();
            
            if (storedToken) {
                // Verify token with backend
                const adminData = await verifyTokenWithBackend(storedToken);
                
                if (adminData) {
                    return {
                        isAdmin: true,
                        admin: adminData,
                        token: storedToken
                    };
                }
            }

            // Fallback: Check useCrypto stored data
            const hasData = useCrypto.hasStoredData();
            if (hasData) {
                const cryptoData = await useCrypto.retrieveUserData();
                if (cryptoData && typeof cryptoData === "object") {
                    const { user, token: cryptoToken } = cryptoData;
                    if (user && user.role === 'admin') {
                        return {
                            isAdmin: true,
                            admin: user,
                            token: cryptoToken
                        };
                    }
                }
            }

            return { isAdmin: false, admin: null, token: null };
        } catch (error) {
            console.error('Error checking admin login:', error);
            return { isAdmin: false, admin: null, token: null };
        }
    }, [getStoredToken, verifyTokenWithBackend]);

    const cleanupRetry = useCallback(() => {
        if (retryTimeoutRef.current) {
            clearTimeout(retryTimeoutRef.current);
            retryTimeoutRef.current = null;
        }
    }, []);

    const clearCache = useCallback(() => {
        globalAdminCache = null;
    }, []);

    const logout = useCallback(() => {
        // Clear all storage methods
        localStorage.removeItem('auth_token');
        useCrypto.clearStoredData();
        clearCache();
        cleanupRetry();
        setAdmin(null);
        setToken(null);
        setIsLoggedIn(false);
        setError(null);
        setLoading(false);
    }, [clearCache, cleanupRetry]);

    const scheduleRetry = useCallback((retryFunction: () => void) => {
        cleanupRetry();
        retryTimeoutRef.current = setTimeout(retryFunction, RETRY_INTERVAL);
    }, [cleanupRetry]);

    const fetchAdminData = useCallback(async (isRetry = false): Promise<void> => {
        if (!isMountedRef.current) return;

        // Check cache first (if not a retry)
        if (!isRetry && globalAdminCache) {
            const now = Date.now();
            const cacheAge = now - globalAdminCache.timestamp;

            if (cacheAge < CACHE_DURATION) {
                if (!isMountedRef.current) return;
                setAdmin(globalAdminCache.admin);
                setToken(globalAdminCache.token);
                setIsLoggedIn(true);
                setLoading(false);
                setError(null);
                return;
            } else {
                clearCache();
            }
        }

        setLoading(true);
        if (!isRetry) {
            setError(null);
        }

        try {
            const { isAdmin, admin: adminData, token: authToken } = await checkAdminLogin();
            
            if (!isMountedRef.current) return;

            if (isAdmin && adminData && authToken) {
                setAdmin(adminData);
                setToken(authToken);
                setIsLoggedIn(true);
                setError(null);
                cleanupRetry();

                // Update cache
                globalAdminCache = {
                    admin: adminData,
                    token: authToken,
                    timestamp: Date.now()
                };

                console.log('Admin authenticated successfully');
            } else {
                // Not an admin or no valid auth
                setAdmin(null);
                setToken(null);
                setIsLoggedIn(false);
                setError(null);
                cleanupRetry();
            }
        } catch (error) {
            console.error('Error fetching admin data:', error);

            if (!isMountedRef.current) return;

            const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
            setError(errorMessage);

            if (errorMessage.includes('not an admin') || errorMessage.includes('Invalid admin data')) {
                logout();
            } else {
                scheduleRetry(() => {
                    if (isMountedRef.current) {
                        console.log('Retrying admin data fetch...');
                        fetchAdminData(true);
                    }
                });
            }
        } finally {
            if (isMountedRef.current) {
                setLoading(false);
            }
        }
    }, [checkAdminLogin, logout, clearCache, cleanupRetry, scheduleRetry]);

    const refreshAuth = useCallback(async (): Promise<void> => {
        try {
            clearCache(); // Clear cache to force fresh fetch
            
            const { isAdmin, admin: adminData, token: authToken } = await checkAdminLogin();
            
            if (!isMountedRef.current) return;

            if (isAdmin && adminData && authToken) {
                setAdmin(adminData);
                setToken(authToken);
                setIsLoggedIn(true);
                setError(null);
                
                // Update cache
                globalAdminCache = {
                    admin: adminData,
                    token: authToken,
                    timestamp: Date.now()
                };

                console.log('Auth refreshed successfully');
            } else {
                setAdmin(null);
                setToken(null);
                setIsLoggedIn(false);
            }
        } catch (error) {
            console.error('Error refreshing auth:', error);
        }
    }, [checkAdminLogin, clearCache]);

    const refetch = useCallback(async (): Promise<void> => {
        cleanupRetry();
        clearCache();
        await fetchAdminData();
    }, [fetchAdminData, clearCache, cleanupRetry]);

    useEffect(() => {
        isMountedRef.current = true;
        fetchAdminData();

        return () => {
            isMountedRef.current = false;
            cleanupRetry();
        };
    }, [fetchAdminData, cleanupRetry]);

    return {
        admin,
        token,
        isLoggedIn,
        loading,
        error,
        refetch,
        logout,
        refreshAuth
    };
};

export const adminCache = {
    clear: () => { globalAdminCache = null; },
    get: () => globalAdminCache,
    isValid: () => {
        if (!globalAdminCache) return false;
        return (Date.now() - globalAdminCache.timestamp) < CACHE_DURATION;
    }
};