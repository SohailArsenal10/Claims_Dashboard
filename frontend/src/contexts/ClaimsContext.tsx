import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { claimsApi, policiesApi } from '../services/api';

// Inline types to avoid Vite module caching issues
interface Claim {
  id: number;
  claimNumber: string;
  policyId: number;
  policyNumber: string;
  policyHolderName: string;
  status: string;
  type: string;
  incidentDate: string;
  reportedDate: string;
  description: string;
  estimatedLoss: number;
  reservedAmount?: number;
  assignedTo: string;
  createdAt: string;
  updatedAt: string;
  claimantCount: number;
  documentCount: number;
}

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

interface CreateClaim {
  policyId: number;
  type: string;
  incidentDate: string;
  description: string;
  estimatedLoss: number;
  assignedTo: string;
  claimants?: CreateClaimant[];
}

interface UpdateClaim {
  status?: string;
  description?: string;
  estimatedLoss?: number;
  reservedAmount?: number;
  assignedTo?: string;
}

interface CreateClaimant {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: string;
  address: string;
}

interface CreatePolicy {
  policyNumber: string;
  policyHolderName: string;
  type: string;
  effectiveDate: string;
  expirationDate: string;
  coverageLimit: number;
  market: string;
}

interface UpdatePolicy {
  policyHolderName?: string;
  expirationDate?: string;
  coverageLimit?: number;
  isActive?: boolean;
}

interface ClaimsContextType {
  claims: Claim[];
  policies: Policy[];
  loading: boolean;
  error: string | null;
  fetchClaims: (params?: { status?: string; assignedTo?: string; policyId?: number }) => Promise<void>;
  fetchPolicies: (params?: { market?: string; isActive?: boolean }) => Promise<void>;
  createClaim: (data: CreateClaim) => Promise<Claim>;
  updateClaim: (id: number, data: UpdateClaim) => Promise<void>;
  deleteClaim: (id: number) => Promise<void>;
  createPolicy: (data: CreatePolicy) => Promise<Policy>;
  updatePolicy: (id: number, data: UpdatePolicy) => Promise<void>;
  deletePolicy: (id: number) => Promise<void>;
}

const ClaimsContext = createContext<ClaimsContextType | undefined>(undefined);

export const ClaimsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchClaims = async (params?: { status?: string; assignedTo?: string; policyId?: number }) => {
    try {
      setLoading(true);
      setError(null);
      console.log('Fetching claims with params:', params);
      console.log('API URL:', 'http://localhost:5296/api/claims');
      const data = await claimsApi.getAll(params);
      console.log('Claims fetched successfully:', data);
      setClaims(data);
    } catch (err) {
      setError('Failed to fetch claims');
      console.error('Error fetching claims:', err);
      console.error('Error details:', JSON.stringify(err, null, 2));
    } finally {
      setLoading(false);
    }
  };

  const fetchPolicies = async (params?: { market?: string; isActive?: boolean }) => {
    try {
      setLoading(true);
      setError(null);
      const data = await policiesApi.getAll(params);
      setPolicies(data);
    } catch (err) {
      setError('Failed to fetch policies');
      console.error('Error fetching policies:', err);
    } finally {
      setLoading(false);
    }
  };

  const createClaim = async (data: CreateClaim): Promise<Claim> => {
    try {
      setLoading(true);
      setError(null);
      const newClaim = await claimsApi.create(data);
      setClaims((prev) => [newClaim, ...prev]);
      return newClaim;
    } catch (err) {
      setError('Failed to create claim');
      console.error('Error creating claim:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateClaim = async (id: number, data: UpdateClaim) => {
    try {
      setLoading(true);
      setError(null);
      await claimsApi.update(id, data);
      setClaims((prev) =>
        prev.map((claim) =>
          claim.id === id ? { ...claim, ...data, updatedAt: new Date().toISOString() } : claim
        )
      );
    } catch (err) {
      setError('Failed to update claim');
      console.error('Error updating claim:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteClaim = async (id: number) => {
    try {
      setLoading(true);
      setError(null);
      await claimsApi.delete(id);
      setClaims((prev) => prev.filter((claim) => claim.id !== id));
    } catch (err) {
      setError('Failed to delete claim');
      console.error('Error deleting claim:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createPolicy = async (data: CreatePolicy): Promise<Policy> => {
    try {
      setLoading(true);
      setError(null);
      const newPolicy = await policiesApi.create(data);
      setPolicies((prev) => [newPolicy, ...prev]);
      return newPolicy;
    } catch (err) {
      setError('Failed to create policy');
      console.error('Error creating policy:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updatePolicy = async (id: number, data: UpdatePolicy) => {
    try {
      setLoading(true);
      setError(null);
      await policiesApi.update(id, data);
      setPolicies((prev) =>
        prev.map((policy) =>
          policy.id === id ? { ...policy, ...data, updatedAt: new Date().toISOString() } : policy
        )
      );
    } catch (err) {
      setError('Failed to update policy');
      console.error('Error updating policy:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deletePolicy = async (id: number) => {
    try {
      setLoading(true);
      setError(null);
      await policiesApi.delete(id);
      setPolicies((prev) => prev.filter((policy) => policy.id !== id));
    } catch (err) {
      setError('Failed to delete policy');
      console.error('Error deleting policy:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return (
    <ClaimsContext.Provider
      value={{
        claims,
        policies,
        loading,
        error,
        fetchClaims,
        fetchPolicies,
        createClaim,
        updateClaim,
        deleteClaim,
        createPolicy,
        updatePolicy,
        deletePolicy,
      }}
    >
      {children}
    </ClaimsContext.Provider>
  );
};

export const useClaims = () => {
  const context = useContext(ClaimsContext);
  if (context === undefined) {
    throw new Error('useClaims must be used within a ClaimsProvider');
  }
  return context;
};
