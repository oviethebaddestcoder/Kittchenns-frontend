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

    // Check if user is admin
    const checkAdminLogin = useCallback(async (): Promise<boolean> => {
        try {
            const hasData = useCrypto.hasStoredData();
            if (!hasData) return false;

            const cryptoData = await useCrypto.retrieveUserData();
            if (cryptoData && typeof cryptoData === "object") {
                const { user } = cryptoData;
                return !!(user && user.role === 'admin');
            }
            return false;
        } catch (error) {
            console.error('Error checking admin login:', error);
            return false;
        }
    }, []);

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

        const adminLoggedIn = await checkAdminLogin();
        
        if (!isMountedRef.current) return;
        
        setIsLoggedIn(adminLoggedIn);

        if (!adminLoggedIn) {
            cleanupRetry();
            setAdmin(null);
            setToken(null);
            setLoading(false);
            setError(null);
            return;
        }

        // Check cache first (if not a retry)
        if (!isRetry && globalAdminCache) {
            const now = Date.now();
            const cacheAge = now - globalAdminCache.timestamp;

            if (cacheAge < CACHE_DURATION) {
                if (!isMountedRef.current) return;
                setAdmin(globalAdminCache.admin);
                setToken(globalAdminCache.token);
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
            const cryptoData = await useCrypto.retrieveUserData();

            if (!isMountedRef.current) return;

            if (cryptoData && typeof cryptoData === "object") {
                const { user, token } = cryptoData;

                if (user && user.role === 'admin') {
                    setAdmin(user);
                    setToken(token);
                    setError(null);
                    cleanupRetry();

                    globalAdminCache = {
                        admin: user,
                        token,
                        timestamp: Date.now()
                    };
                } else {
                    throw new Error('User is not an admin');
                }
            } else {
                throw new Error('Invalid admin data structure');
            }
        } catch (error) {
            console.error("Error fetching admin data:", error);

            if (!isMountedRef.current) return;

            const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
            setError(errorMessage);

            if (errorMessage.includes('not an admin') || errorMessage.includes('Invalid admin data')) {
                logout();
            } else {
                console.log(`Scheduling retry in ${RETRY_INTERVAL / 1000} seconds...`);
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
            const cryptoData = await useCrypto.retrieveUserData();
            
            if (!isMountedRef.current) return;

            if (cryptoData && typeof cryptoData === "object") {
                const { user, token } = cryptoData;
                
                if (user && user.role === 'admin') {
                    setAdmin(user);
                    setToken(token);
                    setIsLoggedIn(true);
                    setError(null);
                    
                    globalAdminCache = {
                        admin: user,
                        token,
                        timestamp: Date.now()
                    };
                }
            }
        } catch (error) {
            console.error('Error refreshing auth:', error);
        }
    }, []);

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