import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { claimsApi, policiesApi, getErrorMessage } from '../services/api';

interface Document {
  id: number;
  claimId: number;
  fileName: string;
  fileType: string;
  fileSize: number;
  filePath?: string;
  description?: string;
  type: string;
  uploadedAt: string;
  uploadedBy: string;
}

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
  reportedDate: string;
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
  totalCount: number;
  currentPage: number;
  pageSize: number;
  fetchClaims: (params?: { page?: number; pageSize?: number; status?: string; assignedTo?: string; policyId?: number; type?: string }) => Promise<void>;
  fetchPolicies: (params?: { market?: string; isActive?: boolean }) => Promise<void>;
  getClaimById: (id: number) => Promise<Claim>;
  createClaim: (data: CreateClaim) => Promise<Claim>;
  updateClaim: (id: number, data: UpdateClaim) => Promise<void>;
  deleteClaim: (id: number) => Promise<void>;
  createPolicy: (data: CreatePolicy) => Promise<Policy>;
  updatePolicy: (id: number, data: UpdatePolicy) => Promise<void>;
  deletePolicy: (id: number) => Promise<void>;
  importSampleData: () => Promise<void>;
  uploadDocument: (claimId: number, file: File, description?: string, type?: string) => Promise<Document>;
  getDocuments: (claimId: number) => Promise<Document[]>;
  deleteDocument: (documentId: number) => Promise<void>;
}

const ClaimsContext = createContext<ClaimsContextType | undefined>(undefined);

export const ClaimsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const fetchClaims = async (params?: { page?: number; pageSize?: number; status?: string; assignedTo?: string; policyId?: number; type?: string }) => {
    try {
      setLoading(true);
      setError(null);
      const result = await claimsApi.getAll(params);
      setClaims(result.data);
      setTotalCount(result.totalCount);
      if (params?.page) setCurrentPage(params.page);
      if (params?.pageSize) setPageSize(params.pageSize);
    } catch (err) {
      setError(getErrorMessage(err));
      console.error('Error fetching claims:', err);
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
      setError(getErrorMessage(err));
      console.error('Error fetching policies:', err);
    } finally {
      setLoading(false);
    }
  };

  const getClaimById = async (id: number): Promise<Claim> => {
    try {
      setLoading(true);
      setError(null);
      const claim = await claimsApi.getById(id);
      // Update the claim in the context if it exists, or add it if it doesn't
      setClaims((prev) => {
        const index = prev.findIndex((c) => c.id === id);
        if (index >= 0) {
          const updated = [...prev];
          updated[index] = claim;
          return updated;
        } else {
          return [...prev, claim];
        }
      });
      return claim;
    } catch (err) {
      setError(getErrorMessage(err));
      console.error('Error fetching claim:', err);
      throw err;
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
      setError(getErrorMessage(err));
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
      setError(getErrorMessage(err));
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
      setError(getErrorMessage(err));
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
      setError(getErrorMessage(err));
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
      setError(getErrorMessage(err));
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
      setError(getErrorMessage(err));
      console.error('Error deleting policy:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const uploadDocument = async (claimId: number, file: File, description?: string, type?: string): Promise<Document> => {
    try {
      setLoading(true);
      setError(null);
      const document = await claimsApi.uploadDocument(claimId, file, description, type);
      return document;
    } catch (err) {
      setError(getErrorMessage(err));
      console.error('Error uploading document:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const getDocuments = async (claimId: number): Promise<Document[]> => {
    try {
      const documents = await claimsApi.getDocuments(claimId);
      return documents;
    } catch (err) {
      console.error('Error fetching documents:', err);
      throw err;
    }
  };

  const deleteDocument = async (documentId: number) => {
    try {
      setLoading(true);
      setError(null);
      await claimsApi.deleteDocument(documentId);
    } catch (err) {
      setError(getErrorMessage(err));
      console.error('Error deleting document:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const importSampleData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Delete all existing claims
      for (const claim of claims) {
        await claimsApi.delete(claim.id);
      }
      setClaims([]);
      
      // Delete all existing policies
      for (const policy of policies) {
        await policiesApi.delete(policy.id);
      }
      setPolicies([]);
      
      // Create sample policies
      const policy1 = await policiesApi.create({
        policyNumber: 'POL-2024-001',
        policyHolderName: 'Motor Policy - US',
        type: 'Motor',
        effectiveDate: '2024-01-01',
        expirationDate: '2030-12-31',
        coverageLimit: 50000,
        market: 'US'
      });

      const policy2 = await policiesApi.create({
        policyNumber: 'POL-2024-002',
        policyHolderName: 'Property Policy - UK',
        type: 'Property',
        effectiveDate: '2024-01-01',
        expirationDate: '2030-12-31',
        coverageLimit: 100000,
        market: 'UK'
      });

      const policy3 = await policiesApi.create({
        policyNumber: 'POL-2024-003',
        policyHolderName: 'Motor Policy - CA',
        type: 'Motor',
        effectiveDate: '2024-03-01',
        expirationDate: '2030-12-31',
        coverageLimit: 75000,
        market: 'CA'
      });

      setPolicies([policy1, policy2, policy3]);

      // Create sample claims
      const claim1 = await claimsApi.create({
        policyId: policy1.id,
        type: 'Motor',
        incidentDate: '2024-12-10',
        reportedDate: '2024-12-11',
        description: 'Rear-end collision at intersection. Vehicle damage to front bumper and hood.',
        estimatedLoss: 3500,
        assignedTo: 'Sarah Connor'
      });

      const claim2 = await claimsApi.create({
        policyId: policy2.id,
        type: 'Property',
        incidentDate: '2024-12-08',
        reportedDate: '2024-12-09',
        description: 'Water damage from burst pipe in kitchen. Flooring and cabinets affected.',
        estimatedLoss: 12000,
        assignedTo: 'Mike Ross'
      });

      const claim3 = await claimsApi.create({
        policyId: policy3.id,
        type: 'Motor',
        incidentDate: '2024-12-05',
        reportedDate: '2024-12-06',
        description: 'Side-swipe collision in parking lot. Driver side door and mirror damaged.',
        estimatedLoss: 2500,
        assignedTo: 'Sarah Connor'
      });

      setClaims([claim1, claim2, claim3]);
    } catch (err) {
      setError(getErrorMessage(err));
      console.error('Error importing sample data:', err);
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
        totalCount,
        currentPage,
        pageSize,
        fetchClaims,
        fetchPolicies,
        getClaimById,
        createClaim,
        updateClaim,
        deleteClaim,
        createPolicy,
        updatePolicy,
        deletePolicy,
        importSampleData,
        uploadDocument,
        getDocuments,
        deleteDocument,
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
