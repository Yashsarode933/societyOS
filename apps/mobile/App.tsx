import { registerRootComponent } from 'expo';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      {/* Expo Router handles navigation - layout.tsx in src/app provides Stack */}
    </QueryClientProvider>
  );
}

registerRootComponent(App);
