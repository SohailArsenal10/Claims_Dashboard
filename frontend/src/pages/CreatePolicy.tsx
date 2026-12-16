import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useClaims } from '../contexts/ClaimsContext';

const CreatePolicy: React.FC = () => {
  const navigate = useNavigate();
  const { createPolicy, loading } = useClaims();
  
  const [formData, setFormData] = useState({
    policyNumber: '',
    policyHolderName: '',
    type: 'Motor',
    effectiveDate: new Date().toISOString().split('T')[0],
    expirationDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
    coverageLimit: 100000,
    market: 'US',
  });

  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      await createPolicy(formData);
      alert('Policy created successfully!');
      navigate('/policies');
    } catch (err: any) {
      const errorMessage = err?.response?.data || err?.message || 'Failed to create policy';
      setError(errorMessage);
      alert(`Error: ${errorMessage}`);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <button
          onClick={() => navigate('/policies')}
          className="text-blue-600 hover:text-blue-800 mb-4 inline-block"
        >
          ← Back to Policies
        </button>
        <h1 className="text-3xl font-bold text-gray-900">Create New Policy</h1>
        <p className="text-sm text-yellow-600 mt-1">
          ⚠️ Demo Mode: In production, policy management would be restricted to underwriters/admins only. Claims adjusters would have view-only access. (See OUTOFSCOPE.md for details)
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      <div className="bg-white shadow rounded-lg p-6">
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Policy Number */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Policy Number *
              </label>
              <input
                type="text"
                required
                value={formData.policyNumber}
                onChange={(e) => setFormData({ ...formData, policyNumber: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                placeholder="e.g., POL-2024-001"
              />
            </div>

            {/* Policy Holder Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Policy Holder Name *
              </label>
              <input
                type="text"
                required
                value={formData.policyHolderName}
                onChange={(e) => setFormData({ ...formData, policyHolderName: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                placeholder="e.g., Motor Policy - US"
              />
            </div>

            {/* Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Type *
              </label>
              <select
                required
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              >
                <option value="Motor">Motor</option>
                <option value="Property">Property</option>
                <option value="Liability">Liability</option>
              </select>
            </div>

            {/* Market */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Market *
              </label>
              <select
                required
                value={formData.market}
                onChange={(e) => setFormData({ ...formData, market: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              >
                <option value="US">US</option>
                <option value="UK">UK</option>
                <option value="CA">CA</option>
                <option value="AU">AU</option>
                <option value="SG">SG</option>
                <option value="HK">HK</option>
              </select>
            </div>

            {/* Effective Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Effective Date *
              </label>
              <input
                type="date"
                required
                value={formData.effectiveDate}
                onChange={(e) => setFormData({ ...formData, effectiveDate: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              />
            </div>

            {/* Expiration Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Expiration Date *
              </label>
              <input
                type="date"
                required
                value={formData.expirationDate}
                onChange={(e) => setFormData({ ...formData, expirationDate: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              />
            </div>

            {/* Coverage Limit */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Coverage Limit ($) *
              </label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={formData.coverageLimit}
                onChange={(e) => setFormData({ ...formData, coverageLimit: Number(e.target.value) })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                placeholder="e.g., 100000"
              />
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition disabled:bg-gray-400"
            >
              {loading ? 'Creating...' : 'Create Policy'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/policies')}
              className="bg-gray-200 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-300 transition"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreatePolicy;
