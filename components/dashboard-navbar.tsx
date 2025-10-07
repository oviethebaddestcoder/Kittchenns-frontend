"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  MapPin,
  ChevronDown,
  ShoppingCart,
  User,
  Package,
  Search,
  Crown,
  Home,
} from "lucide-react";
import {
  Dropdown,
  DropdownItem,
  DropdownLabel,
  DropdownSeparator,
} from "@/components/ui/dropdown-ui";
import { SearchBar } from "@/components/search-bar";
import { useUserData } from "@/hooks/use-user";

interface DashboardNavbarProps {
  selectedLocation: string;
  cartItemCount: number;
  onSearch?: (query: string) => void;
  cartBounce?: boolean;
  onLocationChange?: () => void; // Add this prop
}

export function DashboardNavbar({
  selectedLocation,
  cartItemCount,
  onSearch,
  cartBounce = false,
  onLocationChange, // Add this
}: DashboardNavbarProps) {
  const router = useRouter();
  const { isLoggedIn, logout, user, isLoading } = useUserData();
  const [isClientReady, setIsClientReady] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);

  // Ensure client-side hydration is complete
  useEffect(() => {
    setIsClientReady(true);
  }, []);

  const handleSearchSubmit = (query: string) => {
    if (query.trim()) {
      if (onSearch) {
        onSearch(query);
      } else {
        router.push(`/search?q=${encodeURIComponent(query)}`);
      }
      setShowMobileSearch(false);
    }
  };

  const handleNavigation = (path: string) => {
    router.push(path);
  };

  // Updated logout handler that redirects to home page
  const handleLogout = () => {
    logout();
    router.push("/"); // Redirect to home page after logout
  };

  // Handle location change - either use callback or navigate
  const handleLocationClick = () => {
    if (onLocationChange) {
      onLocationChange(); // Use the modal
    } else {
      router.push("/select-location"); // Fallback to full page
    }
  };

  // Show loading skeleton during initial load
  if (!isClientReady || isLoading) {
    return (
      <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex-shrink-0">
              <h1 className="text-xl sm:text-2xl font-bold text-primary">
                Quick Market
              </h1>
            </div>
            <div className="flex items-center space-x-2">
              <div className="animate-pulse h-9 w-20 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </nav>
    );
  }

  return (
    <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-border shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Navbar Row */}
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex-shrink-0">
            <Link href="/dashboard" className="flex items-center">
              <h1 className="text-xl sm:text-2xl font-bold text-primary cursor-pointer hover:text-primary/80 transition-colors">
                Quick Market
              </h1>
            </Link>
          </div>

          {/* Location Indicator - Hidden on mobile */}
          <div className="hidden md:flex items-center space-x-2 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4 text-primary" />
            <span>Delivering to</span>
            <Button
              variant="ghost"
              size="sm"
              className="p-0 h-auto font-medium text-foreground hover:text-primary hover:bg-transparent"
              onClick={handleLocationClick}
            >
              {selectedLocation}
              <ChevronDown className="h-3 w-3 ml-1" />
            </Button>
          </div>

          {/* Enhanced Search Bar - Hidden on mobile */}
          <div className="hidden sm:flex flex-1 max-w-md mx-4">
            <SearchBar
              onSearch={handleSearchSubmit}
              placeholder="Search for products..."
              className="w-full"
            />
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* Mobile Search Toggle Button */}
            <Button
              variant="ghost"
              size="sm"
              className="sm:hidden p-2"
              onClick={() => setShowMobileSearch(!showMobileSearch)}
              aria-label="Toggle search"
            >
              <Search className="h-5 w-5" />
            </Button>

            {isLoggedIn ? (
              <>
                {/* Cart - Hidden on small screens */}
                <Button
                  variant="ghost"
                  size="sm"
                  className={`relative hidden md:flex p-2 ${cartBounce ? 'animate-bounce' : ''}`}
                  onClick={() => handleNavigation("/cart")}
                  aria-label="Shopping cart"
                >
                  <ShoppingCart className="h-5 w-5" />
                  {cartItemCount > 0 && (
                    <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs bg-primary">
                      {cartItemCount > 99 ? "99+" : cartItemCount}
                    </Badge>
                  )}
                </Button>

                {/* User Profile Dropdown */}
                <Dropdown
                  trigger={
                    <Button
                      variant="ghost"
                      size="sm"
                      className="flex items-center gap-1 p-2"
                    >
                      <User className="h-5 w-5" />
                      <ChevronDown className="h-4 w-4 hidden sm:block" />
                    </Button>
                  }
                  side="bottom"
                  align="end"
                >
                  <DropdownLabel>
                    {user?.name || user?.email || 'My Account'}
                  </DropdownLabel>
                  <DropdownSeparator />

                  <DropdownItem onClick={() => handleNavigation("/profile")}>
                    <User className="mr-2 h-4 w-4" />
                    Profile Settings
                  </DropdownItem>

                  <DropdownItem onClick={() => handleNavigation("/orders")}>
                    <Package className="mr-2 h-4 w-4" />
                    Order History
                  </DropdownItem>

                  <DropdownItem onClick={() => handleNavigation("/subscriptions")}>
                    <Crown className="mr-2 h-4 w-4 text-yellow-600" />
                    Subscription Plans
                  </DropdownItem>

                  {/* Mobile-only cart item */}
                  <div className="md:hidden">
                    <DropdownItem onClick={() => handleNavigation("/cart")}>
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center">
                          <ShoppingCart className="mr-2 h-4 w-4" />
                          Shopping Cart
                        </div>
                        {cartItemCount > 0 && (
                          <Badge className="h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs">
                            {cartItemCount > 99 ? "99+" : cartItemCount}
                          </Badge>
                        )}
                      </div>
                    </DropdownItem>
                  </div>

                  {/* Updated location change to use modal */}
                  <DropdownItem onClick={handleLocationClick}>
                    <MapPin className="mr-2 h-4 w-4" />
                    Change Location
                  </DropdownItem>

                  <DropdownSeparator />

                  {/* Updated sign out to redirect to home page */}
                  <DropdownItem destructive onClick={handleLogout}>
                    Sign Out
                  </DropdownItem>
                </Dropdown>
              </>
            ) : (
              /* Guest User Actions - Only shown when NOT logged in */
              <div className="flex items-center space-x-2">
                <Button
                  className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-full px-4 sm:px-6 py-2 text-sm font-medium"
                  onClick={() => handleNavigation("/auth/login")}
                >
                  Sign In
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Search Bar - Shows when toggled */}
        {showMobileSearch && (
          <div className="sm:hidden pb-3 animate-slide-down">
            <SearchBar
              onSearch={handleSearchSubmit}
              placeholder="Search for products..."
              className="w-full"
            />
          </div>
        )}

        {/* Mobile Location Indicator - Now clickable */}
        <div className="md:hidden flex items-center justify-center space-x-2 text-xs text-muted-foreground pb-2 pt-1">
          <MapPin className="h-3 w-3 text-primary" />
          <span>Delivering to</span>
          <Button
            variant="ghost"
            size="sm"
            className="p-0 h-auto font-medium text-foreground hover:text-primary hover:bg-transparent"
            onClick={handleLocationClick}
          >
            {selectedLocation}
          </Button>
        </div>
      </div>

      {/* Mobile Bottom Navigation - Only for logged-in users */}
      {isLoggedIn && (
        <div className="md:hidden border-t border-border bg-white">
          <div className="flex items-center justify-around px-2 py-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleNavigation("/dashboard")}
              className="flex flex-col items-center gap-1 px-3 py-2 h-auto"
            >
              <Home className="h-5 w-5" />
              <span className="text-xs">Home</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleNavigation("/cart")}
              className="flex flex-col items-center gap-1 px-3 py-2 h-auto relative"
            >
              <ShoppingCart className="h-5 w-5" />
              <span className="text-xs">Cart</span>
              {cartItemCount > 0 && (
                <Badge className="absolute top-1 right-2 h-4 w-4 rounded-full p-0 flex items-center justify-center text-[10px]">
                  {cartItemCount > 9 ? "9+" : cartItemCount}
                </Badge>
              )}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleNavigation("/subscriptions")}
              className="flex flex-col items-center gap-1 px-3 py-2 h-auto"
            >
              <Crown className="h-5 w-5 text-yellow-600" />
              <span className="text-xs">Plans</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleNavigation("/orders")}
              className="flex flex-col items-center gap-1 px-3 py-2 h-auto"
            >
              <Package className="h-5 w-5" />
              <span className="text-xs">Orders</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleNavigation("/profile")}
              className="flex flex-col items-center gap-1 px-3 py-2 h-auto"
            >
              <User className="h-5 w-5" />
              <span className="text-xs">Profile</span>
            </Button>
          </div>
        </div>
      )}

      <style jsx global>{`
        @keyframes slide-down {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-slide-down {
          animation: slide-down 0.2s ease-out;
        }
      `}</style>
    </nav>
  );
}