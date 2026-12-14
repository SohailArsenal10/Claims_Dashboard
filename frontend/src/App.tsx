import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ClaimsProvider } from './contexts/ClaimsContext';
import ClaimsDashboard from './pages/ClaimsDashboard';
import ClaimDetail from './pages/ClaimDetail';
import CreateClaimForm from './pages/CreateClaim';

function App() {
  console.log('App component rendering');
  return (
    <ClaimsProvider>
      <Router>
        <div className="min-h-screen bg-gray-100">
          <div className="p-4 bg-blue-500 text-white">Claims Workbench - Test</div>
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

export default App;
