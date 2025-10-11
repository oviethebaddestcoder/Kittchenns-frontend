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

let globalAdminCache: AdminCache | null = null;

export const useAdminData = (): AdminDataHook => {
    const [admin, setAdmin] = useState<Admin | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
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

    // Helper function to get user data from storage
    const getStoredUserData = useCallback((): Admin | null => {
        try {
            // Check localStorage first
            const localUserData = localStorage.getItem('user_data');
            if (localUserData) {
                const user = JSON.parse(localUserData);
                if (user && user.role === 'admin') {
                    return user;
                }
            }

            // Check useCrypto storage
            const cryptoData = useCrypto.retrieveUserData();
            if (cryptoData && typeof cryptoData === "object" && cryptoData.user) {
                const user = cryptoData.user;
                if (user.role === 'admin') {
                    return user;
                }
            }

            return null;
        } catch (error) {
            console.error('Error getting stored user data:', error);
            return null;
        }
    }, []);

    // Simple JWT token decoding (client-side only)
    const decodeJWT = useCallback((token: string): any => {
        try {
            const tokenParts = token.split('.');
            if (tokenParts.length === 3) {
                const payload = JSON.parse(atob(tokenParts[1]));
                return payload;
            }
            return null;
        } catch (error) {
            console.error('Error decoding JWT:', error);
            return null;
        }
    }, []);

    // Check if token is expired
    const isTokenExpired = useCallback((token: string): boolean => {
        try {
            const payload = decodeJWT(token);
            if (payload && payload.exp) {
                const currentTime = Date.now() / 1000; // Convert to seconds
                return payload.exp < currentTime;
            }
            return false; // If no expiration, assume valid
        } catch (error) {
            console.error('Error checking token expiration:', error);
            return true; // If error, assume expired
        }
    }, [decodeJWT]);

    // Check if user is admin (client-side only)
    const checkAdminLogin = useCallback(async (): Promise<{ isAdmin: boolean; admin: Admin | null; token: string | null }> => {
        try {
            // First, try to get token from any storage
            const storedToken = getStoredToken();
            
            if (storedToken) {
                console.log('🔑 Found stored token');

                // Check if token is expired
                if (isTokenExpired(storedToken)) {
                    console.log('❌ Token expired');
                    localStorage.removeItem('auth_token');
                    localStorage.removeItem('user_data');
                    useCrypto.clearStoredData();
                    return { isAdmin: false, admin: null, token: null };
                }

                // Get user data from storage
                const userData = getStoredUserData();
                
                if (userData) {
                    console.log('✅ Found admin user data in storage');
                    return {
                        isAdmin: true,
                        admin: userData,
                        token: storedToken
                    };
                }

                // If no user data in storage, try to decode from token
                const tokenPayload = decodeJWT(storedToken);
                if (tokenPayload && (tokenPayload.role === 'admin' || tokenPayload.isAdmin)) {
                    console.log('✅ Admin role found in token');
                    
                    // Create admin object from token payload
                    const adminFromToken: Admin = {
                        id: tokenPayload.userId || tokenPayload.id || 'unknown',
                        email: tokenPayload.email || 'unknown@kittchens.com',
                        firstName: tokenPayload.firstName || tokenPayload.first_name || 'Admin',
                        lastName: tokenPayload.lastName || tokenPayload.last_name || 'User',
                        phone: tokenPayload.phone || '',
                        role: 'admin',
                        emailVerified: tokenPayload.emailVerified || tokenPayload.email_verified || true,
                        createdAt: tokenPayload.createdAt || new Date().toISOString()
                    };

                    // Store the decoded user data for future use
                    localStorage.setItem('user_data', JSON.stringify(adminFromToken));

                    return {
                        isAdmin: true,
                        admin: adminFromToken,
                        token: storedToken
                    };
                }
            }

            // Fallback: Check useCrypto stored data
            console.log('🔄 Checking crypto storage...');
            const hasData = useCrypto.hasStoredData();
            if (hasData) {
                const cryptoData = await useCrypto.retrieveUserData();
                if (cryptoData && typeof cryptoData === "object") {
                    const { user, token: cryptoToken } = cryptoData;
                    if (user && (user.role === 'admin' || user.is_admin)) {
                        console.log('✅ Found admin data in crypto storage');
                        return {
                            isAdmin: true,
                            admin: user,
                            token: cryptoToken
                        };
                    }
                }
            }

            console.log('❌ No valid admin session found');
            return { isAdmin: false, admin: null, token: null };
        } catch (error) {
            console.error('💥 Error checking admin login:', error);
            return { isAdmin: false, admin: null, token: null };
        }
    }, [getStoredToken, getStoredUserData, decodeJWT, isTokenExpired]);

    const clearCache = useCallback(() => {
        globalAdminCache = null;
        console.log('🧹 Admin cache cleared');
    }, []);

    const logout = useCallback(() => {
        console.log('🚪 Logging out admin...');
        // Clear all storage methods
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user_data');
        useCrypto.clearStoredData();
        clearCache();
        setAdmin(null);
        setToken(null);
        setIsLoggedIn(false);
        setError(null);
        setLoading(false);
        console.log('✅ Admin logged out successfully');
    }, [clearCache]);

    const fetchAdminData = useCallback(async (): Promise<void> => {
        if (!isMountedRef.current) return;

        console.log('🔄 Fetching admin data...');

        // Check cache first
        if (globalAdminCache) {
            const now = Date.now();
            const cacheAge = now - globalAdminCache.timestamp;

            if (cacheAge < CACHE_DURATION) {
                console.log('📦 Using cached admin data');
                if (!isMountedRef.current) return;
                setAdmin(globalAdminCache.admin);
                setToken(globalAdminCache.token);
                setIsLoggedIn(true);
                setLoading(false);
                setError(null);
                return;
            } else {
                console.log('📦 Cache expired, clearing...');
                clearCache();
            }
        }

        setLoading(true);
        setError(null);

        try {
            const { isAdmin, admin: adminData, token: authToken } = await checkAdminLogin();
            
            if (!isMountedRef.current) return;

            if (isAdmin && adminData && authToken) {
                console.log('✅ Admin authentication successful');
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

                console.log('💾 Admin data cached');
            } else {
                // Not an admin or no valid auth
                console.log('❌ No valid admin session');
                setAdmin(null);
                setToken(null);
                setIsLoggedIn(false);
                setError(null);
            }
        } catch (error) {
            console.error('💥 Error fetching admin data:', error);

            if (!isMountedRef.current) return;

            const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
            setError(errorMessage);

            if (errorMessage.includes('not an admin') || errorMessage.includes('Invalid admin data')) {
                console.log('🚫 User is not admin, logging out...');
                logout();
            }
        } finally {
            if (isMountedRef.current) {
                setLoading(false);
                console.log('✅ Admin data fetch completed');
            }
        }
    }, [checkAdminLogin, logout, clearCache]);

    const refreshAuth = useCallback(async (): Promise<void> => {
        try {
            console.log('🔄 Refreshing auth...');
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

                console.log('✅ Auth refreshed successfully');
            } else {
                console.log('❌ Auth refresh failed - not admin');
                setAdmin(null);
                setToken(null);
                setIsLoggedIn(false);
            }
        } catch (error) {
            console.error('💥 Error refreshing auth:', error);
        }
    }, [checkAdminLogin, clearCache]);

    const refetch = useCallback(async (): Promise<void> => {
        console.log('🔄 Manual refetch triggered');
        clearCache();
        await fetchAdminData();
    }, [fetchAdminData, clearCache]);

    useEffect(() => {
        isMountedRef.current = true;
        console.log('🏁 useAdminData mounted');
        fetchAdminData();

        return () => {
            console.log('🏁 useAdminData unmounted');
            isMountedRef.current = false;
        };
    }, [fetchAdminData]);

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
    clear: () => { 
        globalAdminCache = null;
        console.log('🧹 Admin cache cleared manually');
    },
    get: () => globalAdminCache,
    isValid: () => {
        if (!globalAdminCache) return false;
        const isValid = (Date.now() - globalAdminCache.timestamp) < CACHE_DURATION;
        console.log(`📦 Cache validity: ${isValid}`);
        return isValid;
    }
};