import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ClaimsProvider } from './contexts/ClaimsContext';
import ClaimsDashboard from './pages/ClaimsDashboard';
import ClaimDetail from './pages/ClaimDetail';
import CreateClaimForm from './pages/CreateClaim';

function App() {
  return (
    <ClaimsProvider>
      <Router>
        <div className="min-h-screen bg-gray-100">
          <Routes>
            <Route path="/" element={<ClaimsDashboard />} />
            <Route path="/claims/:id" element={<ClaimDetail />} />
            <Route path="/claims/new" element={<CreateClaimForm />} />
          </Routes>
        </div>
      </Router>
    </ClaimsProvider>
  );
}

// Add error boundary
class ErrorBoundary extends React.Component<{children: React.ReactNode}, {hasError: boolean}> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return <div className="p-4 text-red-600">Something went wrong. Please refresh the page.</div>;
    }
    return this.props.children;
  }
}

export default function AppWrapper() {
  return (
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}
