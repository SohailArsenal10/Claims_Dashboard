import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

interface Policy {
  id: number;
  policyNumber: string;
  policyHolderName: string;
  type: string;
  effectiveDate: string;
  expirationDate: string;
  coverageLimit: number;
  market: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  claimCount: number;
}

const PolicyDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Policy>>({});

  useEffect(() => {
    fetchPolicy();
  }, [id]);

  const fetchPolicy = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`http://localhost:5296/api/policies/${id}`);
      if (!response.ok) throw new Error('Failed to fetch policy');
      const data = await response.json();
      setPolicy(data);
      setEditForm(data);
    } catch (err) {
      setError('Failed to load policy');
      console.error('Error fetching policy:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!policy) return;

    try {
      const response = await fetch(`http://localhost:5296/api/policies/${policy.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });

      if (!response.ok) throw new Error('Failed to update policy');

      await fetchPolicy();
      setIsEditing(false);
    } catch (err) {
      console.error('Failed to update policy:', err);
      alert('Failed to update policy');
    }
  };

  const handleDelete = async () => {
    if (!policy || !window.confirm('Are you sure you want to delete this policy?')) return;

    try {
      const response = await fetch(`http://localhost:5296/api/policies/${policy.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Failed to delete policy');

      navigate('/policies');
    } catch (err) {
      console.error('Failed to delete policy:', err);
      alert('Failed to delete policy');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-gray-600">Loading policy...</div>
      </div>
    );
  }

  if (error || !policy) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-gray-600">{error || 'Policy not found'}</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <button
          onClick={() => navigate('/policies')}
          className="text-blue-600 hover:text-blue-800 mb-4 inline-block"
        >
          ← Back to Policies
        </button>
        <h1 className="text-3xl font-bold text-gray-900">Policy Details</h1>
        <p className="text-sm text-yellow-600 mt-1">
          ⚠️ Demo Mode: In production, policy management would be restricted to underwriters/admins only. Claims adjusters would have view-only access. (See OUTOFSCOPE.md for details)
        </p>
      </div>

      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{policy.policyNumber}</h2>
            <p className="text-gray-600">{policy.policyHolderName}</p>
          </div>
          <div className="flex gap-2">
            {!isEditing ? (
              <button
                onClick={() => setIsEditing(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
              >
                Edit
              </button>
            ) : (
              <>
                <button
                  onClick={handleSave}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition mr-2"
                >
                  Save
                </button>
                <button
                  onClick={() => setIsEditing(false)}
                  className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition"
                >
                  Cancel
                </button>
              </>
            )}
            <button
              onClick={handleDelete}
              className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition"
            >
              Delete
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Policy Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Policy Information</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Policy Number</label>
              {isEditing ? (
                <input
                  type="text"
                  value={editForm.policyNumber || ''}
                  onChange={(e) => setEditForm({ ...editForm, policyNumber: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              ) : (
                <p className="text-gray-900">{policy.policyNumber}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Policy Holder Name</label>
              {isEditing ? (
                <input
                  type="text"
                  value={editForm.policyHolderName || ''}
                  onChange={(e) => setEditForm({ ...editForm, policyHolderName: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              ) : (
                <p className="text-gray-900">{policy.policyHolderName}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <p className="text-gray-900">{policy.type}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Market</label>
              <p className="text-gray-900">{policy.market}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                policy.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}>
                {policy.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>

          {/* Coverage Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Coverage Information</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Coverage Limit</label>
              {isEditing ? (
                <input
                  type="number"
                  value={editForm.coverageLimit || 0}
                  onChange={(e) => setEditForm({ ...editForm, coverageLimit: Number(e.target.value) })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              ) : (
                <p className="text-gray-900">${policy.coverageLimit.toLocaleString()}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Effective Date</label>
              <p className="text-gray-900">{new Date(policy.effectiveDate).toLocaleDateString()}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Expiration Date</label>
              {isEditing ? (
                <input
                  type="date"
                  value={editForm.expirationDate?.split('T')[0] || ''}
                  onChange={(e) => setEditForm({ ...editForm, expirationDate: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              ) : (
                <p className="text-gray-900">{new Date(policy.expirationDate).toLocaleDateString()}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Claims Count</label>
              <p className="text-gray-900">{policy.claimCount}</p>
            </div>
          </div>
        </div>

        {/* Timestamps */}
        <div className="mt-6 pt-6 border-t">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Timestamps</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Created:</span>
              <span className="ml-2 text-gray-900">{new Date(policy.createdAt).toLocaleString()}</span>
            </div>
            <div>
              <span className="text-gray-500">Updated:</span>
              <span className="ml-2 text-gray-900">{new Date(policy.updatedAt).toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PolicyDetail;
