import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ClaimsProvider } from './contexts/ClaimsContext';
import ClaimsDashboard from './pages/ClaimsDashboard';
import ClaimDetail from './pages/ClaimDetail';
import CreateClaimForm from './pages/CreateClaim';
import PoliciesDashboard from './pages/PoliciesDashboard';
import PolicyDetail from './pages/PolicyDetail';
import CreatePolicy from './pages/CreatePolicy';

function App() {
  return (
    <ClaimsProvider>
      <Router>
        <div className="min-h-screen bg-gray-100">
          <Routes>
            <Route path="/" element={<ClaimsDashboard />} />
            <Route path="/policies" element={<PoliciesDashboard />} />
            <Route path="/policies/new" element={<CreatePolicy />} />
            <Route path="/policies/:id" element={<PolicyDetail />} />
            <Route path="/claims/:id" element={<ClaimDetail />} />
            <Route path="/claims/new" element={<CreateClaimForm />} />
          </Routes>
        </div>
      </Router>
    </ClaimsProvider>
  );
}

export default App;
