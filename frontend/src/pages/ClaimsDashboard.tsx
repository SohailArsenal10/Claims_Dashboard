import React, { useEffect, useState } from 'react';
import { useClaims } from '../contexts/ClaimsContext';

const ClaimsDashboard: React.FC = () => {
  const { claims, loading, error, fetchClaims, deleteClaim, importSampleData } = useClaims();
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterAssignedTo, setFilterAssignedTo] = useState<string>('');
  const [showQuickStart, setShowQuickStart] = useState(false);

  useEffect(() => {
    fetchClaims();
  }, []);

  const handleFilter = () => {
    const params: any = {};
    if (filterStatus) params.status = filterStatus;
    if (filterAssignedTo) params.assignedTo = filterAssignedTo;
    fetchClaims(params);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this claim?')) {
      try {
        await deleteClaim(id);
      } catch (err) {
        console.error('Failed to delete claim:', err);
      }
    }
  };

  const handleImportSampleData = async () => {
    if (!window.confirm('This will replace all existing data with sample data. Are you sure?')) {
      return;
    }

    try {
      await importSampleData();
      alert('Sample data imported successfully!');
    } catch (err) {
      console.error('Failed to import sample data:', err);
      alert('Failed to import sample data. Please try again.');
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      Submitted: 'bg-blue-100 text-blue-800',
      UnderReview: 'bg-yellow-100 text-yellow-800',
      Investigation: 'bg-orange-100 text-orange-800',
      Approved: 'bg-green-100 text-green-800',
      Rejected: 'bg-red-100 text-red-800',
      Settled: 'bg-purple-100 text-purple-800',
      Closed: 'bg-gray-100 text-gray-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  if (loading && claims.length === 0) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-gray-600">Loading claims...</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Claims Dashboard</h1>
        {claims.length > 0 && (
          <div className="flex gap-3">
            <button
              onClick={() => setShowQuickStart(!showQuickStart)}
              className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition"
            >
              Help
            </button>
            <button
              onClick={() => (window.location.href = '/claims/new')}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
            >
              New Claim
            </button>
          </div>
        )}
        {claims.length === 0 && (
          <button
            onClick={() => (window.location.href = '/claims/new')}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            New Claim
          </button>
        )}
      </div>

      {claims.length > 0 && showQuickStart && (
        <div className="bg-blue-50 rounded-lg p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h4 className="font-semibold text-blue-900">Quick Start Guide</h4>
            <button
              onClick={() => setShowQuickStart(false)}
              className="text-blue-600 hover:text-blue-800 text-sm"
            >
              Close
            </button>
          </div>
          <ol className="text-sm text-blue-800 space-y-2">
            <li>Click "New Claim" to create a new claim</li>
            <li>Select a policy from the dropdown (e.g., Motor Policy - US)</li>
            <li>Choose the claim type (Motor, Property, Liability, or Other)</li>
            <li>Enter the incident date and reported date</li>
            <li>Provide a description of the incident</li>
            <li>Enter the estimated loss amount</li>
            <li>Assign the claim to an adjuster</li>
            <li>Optionally add claimants (policy holder, driver, witness, etc.)</li>
            <li>Click "Create Claim" to submit</li>
            <li>View and edit claim details from the dashboard</li>
          </ol>
        </div>
      )}

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white shadow rounded-lg p-4 mb-6">
        <div className="flex gap-4 items-end">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
            >
              <option value="">All Statuses</option>
              <option value="Submitted">Submitted</option>
              <option value="UnderReview">Under Review</option>
              <option value="Investigation">Investigation</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Settled">Settled</option>
              <option value="Closed">Closed</option>
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Assigned To</label>
            <input
              type="text"
              value={filterAssignedTo}
              onChange={(e) => setFilterAssignedTo(e.target.value)}
              placeholder="Enter assignee name"
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
            />
          </div>
          <button
            onClick={handleFilter}
            className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition"
          >
            Filter
          </button>
          <button
            onClick={() => {
              setFilterStatus('');
              setFilterAssignedTo('');
              fetchClaims();
            }}
            className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Claims Table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Claim Number
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Policy
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Type
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Assigned To
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Estimated Loss
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {claims.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12">
                  <div className="text-center">
                    <div className="text-6xl mb-4">📋</div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">No claims yet</h3>
                    <p className="text-gray-600 mb-6">Get started by creating your first claim or importing sample data</p>
                    
                    <div className="flex justify-center gap-4">
                      <button
                        onClick={() => (window.location.href = '/claims/new')}
                        className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition"
                      >
                        Create Your First Claim
                      </button>
                      <button
                        onClick={handleImportSampleData}
                        className="bg-gray-600 text-white px-6 py-2 rounded-lg hover:bg-gray-700 transition"
                      >
                        Import Sample Data
                      </button>
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              claims.map((claim) => (
                <tr key={claim.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{claim.claimNumber}</div>
                    <div className="text-sm text-gray-500">{new Date(claim.incidentDate).toLocaleDateString()}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{claim.policyNumber}</div>
                    <div className="text-sm text-gray-500">{claim.policyHolderName}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {claim.type}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(claim.status)}`}>
                      {claim.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {claim.assignedTo}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ${claim.estimatedLoss.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => (window.location.href = `/claims/${claim.id}`)}
                      className="text-blue-600 hover:text-blue-900 mr-3"
                    >
                      View
                    </button>
                    <button
                      onClick={() => handleDelete(claim.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ClaimsDashboard;
