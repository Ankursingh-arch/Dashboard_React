import { RouterProvider } from 'react-router';
import { router } from './routes';
import { StationProvider } from './lib/station-context';
import { ThemeProvider } from './lib/theme-context';

export default function App() {
  return (
    <ThemeProvider>
      <StationProvider>
        <RouterProvider router={router} />
      </StationProvider>
    </ThemeProvider>
  );
}
