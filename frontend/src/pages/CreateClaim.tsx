import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useClaims } from '../contexts/ClaimsContext';

interface CreateClaimDto {
  policyId: number;
  type: string;
  incidentDate: string;
  reportedDate: string;
  description: string;
  estimatedLoss: number;
  assignedTo: string;
  claimants?: CreateClaimantDto[];
}

interface CreateClaimantDto {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: string;
  address: string;
}

const CreateClaimForm: React.FC = () => {
  const navigate = useNavigate();
  const { policies, fetchPolicies, createClaim } = useClaims();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState<CreateClaimDto>({
    policyId: 0,
    type: 'Motor',
    incidentDate: new Date().toISOString().split('T')[0],
    reportedDate: new Date().toISOString().split('T')[0],
    description: '',
    estimatedLoss: 0,
    assignedTo: '',
    claimants: [],
  });

  const [claimantForm, setClaimantForm] = useState<CreateClaimantDto>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    role: 'PolicyHolder',
    address: '',
  });

  useEffect(() => {
    fetchPolicies({ isActive: true });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.policyId) {
      setError('Please select a policy');
      alert('Error: Please select a policy');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const newClaim = await createClaim(formData);
      navigate(`/claims/${newClaim.id}`);
    } catch (err: any) {
      // Use the specific error message from the backend
      const errorMessage = err.response?.data || 'Failed to create claim';
      setError(errorMessage);
      alert(`Error: ${errorMessage}`);
      console.error('Error creating claim:', err);
    } finally {
      setLoading(false);
    }
  };

  const addClaimant = () => {
    if (!claimantForm.firstName || !claimantForm.lastName) {
      setError('Please fill in at least first and last name for the claimant');
      return;
    }
    setFormData({
      ...formData,
      claimants: [...(formData.claimants || []), { ...claimantForm }],
    });
    setClaimantForm({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      role: 'PolicyHolder',
      address: '',
    });
  };

  const removeClaimant = (index: number) => {
    setFormData({
      ...formData,
      claimants: formData.claimants?.filter((_, i) => i !== index) || [],
    });
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <button
          onClick={() => navigate('/')}
          className="text-blue-600 hover:text-blue-900 mb-2 inline-block"
        >
          ← Back to Dashboard
        </button>
        <h1 className="text-3xl font-bold text-gray-900">Create New Claim</h1>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="max-w-4xl">
        <div className="bg-white shadow rounded-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Claim Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Policy *</label>
              <select
                value={formData.policyId}
                onChange={(e) => setFormData({ ...formData, policyId: parseInt(e.target.value) })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                required
              >
                <option value={0}>Select a policy</option>
                {policies.map((policy) => (
                  <option key={policy.id} value={policy.id}>
                    {policy.policyNumber} - {policy.policyHolderName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Claim Type *</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                required
              >
                <option value="Motor">Motor</option>
                <option value="Property">Property</option>
                <option value="Liability">Liability</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Incident Date *</label>
              <input
                type="date"
                value={formData.incidentDate}
                onChange={(e) => setFormData({ ...formData, incidentDate: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Reported Date *</label>
              <input
                type="date"
                value={formData.reportedDate}
                onChange={(e) => setFormData({ ...formData, reportedDate: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Estimated Loss ($) *</label>
              <input
                type="number"
                value={formData.estimatedLoss}
                onChange={(e) => setFormData({ ...formData, estimatedLoss: parseFloat(e.target.value) })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                required
                min="0"
                step="0.01"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={4}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                required
                placeholder="Describe the incident..."
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Assigned To *</label>
              <input
                type="text"
                value={formData.assignedTo}
                onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                required
                placeholder="Enter adjuster name"
              />
            </div>
          </div>
        </div>

        {/* Claimants Section */}
        <div className="bg-white shadow rounded-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Claimants</h2>
          
          {/* Add Claimant Form */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
              <input
                type="text"
                value={claimantForm.firstName}
                onChange={(e) => setClaimantForm({ ...claimantForm, firstName: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
              <input
                type="text"
                value={claimantForm.lastName}
                onChange={(e) => setClaimantForm({ ...claimantForm, lastName: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={claimantForm.email}
                onChange={(e) => setClaimantForm({ ...claimantForm, email: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input
                type="tel"
                value={claimantForm.phone}
                onChange={(e) => setClaimantForm({ ...claimantForm, phone: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
              <select
                value={claimantForm.role}
                onChange={(e) => setClaimantForm({ ...claimantForm, role: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              >
                <option value="PolicyHolder">Policy Holder</option>
                <option value="Driver">Driver</option>
                <option value="Passenger">Passenger</option>
                <option value="ThirdParty">Third Party</option>
                <option value="Witness">Witness</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
              <input
                type="text"
                value={claimantForm.address}
                onChange={(e) => setClaimantForm({ ...claimantForm, address: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="button"
                onClick={addClaimant}
                className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition"
              >
                + Add Claimant
              </button>
            </div>
          </div>

          {/* Claimants List */}
          {formData.claimants && formData.claimants.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Added Claimants:</h3>
              <div className="space-y-2">
                {formData.claimants.map((claimant, index) => (
                  <div key={index} className="flex justify-between items-center bg-gray-50 p-3 rounded">
                    <div>
                      <span className="font-medium">{claimant.firstName} {claimant.lastName}</span>
                      <span className="text-gray-500 ml-2">({claimant.role})</span>
                      {claimant.email && <span className="text-gray-500 ml-2">- {claimant.email}</span>}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeClaimant(index)}
                      className="text-red-600 hover:text-red-900"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-4">
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
          >
            {loading ? 'Creating...' : 'Create Claim'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="bg-gray-200 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-300 transition"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateClaimForm;
