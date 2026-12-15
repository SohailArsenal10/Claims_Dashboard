import axios from 'axios';

const API_BASE_URL = 'http://localhost:5296/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Types
export interface Claim {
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

export interface CreateClaim {
  policyId: number;
  type: string;
  incidentDate: string;
  reportedDate: string;
  description: string;
  estimatedLoss: number;
  assignedTo: string;
  claimants?: CreateClaimant[];
}

export interface UpdateClaim {
  status?: string;
  description?: string;
  estimatedLoss?: number;
  reservedAmount?: number;
  assignedTo?: string;
}

export interface CreateClaimant {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: string;
  address: string;
}

export interface Policy {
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

export interface CreatePolicy {
  policyNumber: string;
  policyHolderName: string;
  type: string;
  effectiveDate: string;
  expirationDate: string;
  coverageLimit: number;
  market: string;
}

export interface UpdatePolicy {
  policyHolderName?: string;
  expirationDate?: string;
  coverageLimit?: number;
  isActive?: boolean;
}

// Claims API
export const claimsApi = {
  getAll: async (params?: { status?: string; assignedTo?: string; policyId?: number }) => {
    const response = await api.get<Claim[]>('/claims', { params });
    return response.data;
  },

  getById: async (id: number) => {
    const response = await api.get<Claim>(`/claims/${id}`);
    return response.data;
  },

  create: async (data: CreateClaim) => {
    const response = await api.post<Claim>('/claims', data);
    return response.data;
  },

  update: async (id: number, data: UpdateClaim) => {
    const response = await api.put(`/claims/${id}`, data);
    return response.data;
  },

  delete: async (id: number) => {
    const response = await api.delete(`/claims/${id}`);
    return response.data;
  },
};

// Policies API
export const policiesApi = {
  getAll: async (params?: { market?: string; isActive?: boolean }) => {
    const response = await api.get<Policy[]>('/policies', { params });
    return response.data;
  },

  getById: async (id: number) => {
    const response = await api.get<Policy>(`/policies/${id}`);
    return response.data;
  },

  create: async (data: CreatePolicy) => {
    const response = await api.post<Policy>('/policies', data);
    return response.data;
  },

  update: async (id: number, data: UpdatePolicy) => {
    const response = await api.put(`/policies/${id}`, data);
    return response.data;
  },

  delete: async (id: number) => {
    const response = await api.delete(`/policies/${id}`);
    return response.data;
  },
};

export default api;
