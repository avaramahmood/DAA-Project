import { useAuth } from '@/hooks/useAuth';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function Header() {
  const { user, signOut } = useAuth();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-background px-4 lg:h-16 lg:px-6">
      <div className="flex-1">
        <h1 className="text-lg font-semibold lg:text-xl">
          {user?.email?.split('@')[0] || 'User'}
        </h1>
      </div>
      <Button variant="ghost" size="icon" onClick={signOut}>
        <LogOut className="h-5 w-5" />
      </Button>
    </header>
  );
}
