import axios from 'axios';

const API_BASE_URL = 'http://localhost:5296/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Circuit breaker for POST calls
class CircuitBreaker {
  private failureCount = 0;
  private lastFailureTime = 0;
  private state: 'closed' | 'open' | 'half-open' = 'closed';
  private readonly timeout = 60000; // 60 seconds

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === 'open') {
      if (Date.now() - this.lastFailureTime > this.timeout) {
        this.state = 'half-open';
      } else {
        throw new Error('Circuit breaker is open - service temporarily unavailable');
      }
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess() {
    this.failureCount = 0;
    this.state = 'closed';
  }

  private onFailure() {
    this.failureCount++;
    this.lastFailureTime = Date.now();
    if (this.failureCount >= 3) {
      this.state = 'open';
    }
  }
}

const circuitBreaker = new CircuitBreaker();

// Retry logic with exponential backoff for network errors
const fetchWithRetry = async <T>(
  fn: () => Promise<T>,
  maxRetries = 3
): Promise<T> => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      // Only retry on network errors
      if (error.code === 'ERR_NETWORK' || error.code === 'ECONNABORTED') {
        if (i === maxRetries - 1) throw error;
        const delay = Math.pow(2, i) * 1000; // Exponential backoff: 1s, 2s, 4s
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        throw error; // Don't retry on other errors
      }
    }
  }
  throw new Error('Max retries exceeded');
};

// Get specific error message
export const getErrorMessage = (error: any): string => {
  if (error.code === 'ERR_NETWORK') {
    return 'Network error - please check your connection';
  }
  if (error.response?.status === 500) {
    return 'Server error - please try again later';
  }
  if (error.code === 'ECONNABORTED') {
    return 'Request timed out - please try again';
  }
  if (error.message === 'Circuit breaker is open - service temporarily unavailable') {
    return 'Service temporarily unavailable - please try again later';
  }
  if (error.response?.status === 400) {
    return error.response.data || 'Invalid request - please check your input';
  }
  if (error.response?.status === 404) {
    return 'Resource not found';
  }
  return 'An error occurred - please try again';
};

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
  getAll: async (params?: { page?: number; pageSize?: number; status?: string; assignedTo?: string; policyId?: number; type?: string }) => {
    const response = await api.get<Claim[]>('/claims', { params });
    return {
      data: response.data,
      totalCount: parseInt(response.headers['x-total-count'] || response.headers['X-Total-Count'] || '0'),
      pageSize: parseInt(response.headers['x-page-size'] || response.headers['X-Page-Size'] || '10'),
    };
  },

  getById: async (id: number) => {
    const response = await api.get<Claim>(`/claims/${id}`);
    return response.data;
  },

  create: async (data: CreateClaim) => {
    return await circuitBreaker.execute(async () => {
      return await fetchWithRetry(async () => {
        const response = await api.post<Claim>('/claims', data);
        return response.data;
      });
    });
  },

  update: async (id: number, data: UpdateClaim) => {
    const response = await api.put(`/claims/${id}`, data);
    return response.data;
  },

  delete: async (id: number) => {
    const response = await api.delete(`/claims/${id}`);
    return response.data;
  },

  uploadDocument: async (claimId: number, file: File, description?: string, type?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    if (description) formData.append('description', description);
    if (type) formData.append('type', type);

    return await circuitBreaker.execute(async () => {
      return await fetchWithRetry(async () => {
        const response = await api.post(`/claims/${claimId}/documents`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        return response.data;
      });
    });
  },

  getDocuments: async (claimId: number) => {
    const response = await api.get(`/claims/${claimId}/documents`);
    return response.data;
  },

  downloadDocument: async (documentId: number) => {
    const response = await api.get(`/claims/documents/${documentId}/download`, {
      responseType: 'blob',
    });
    return response.data;
  },

  deleteDocument: async (documentId: number) => {
    const response = await api.delete(`/claims/documents/${documentId}`);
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
    return await circuitBreaker.execute(async () => {
      return await fetchWithRetry(async () => {
        const response = await api.post<Policy>('/policies', data);
        return response.data;
      });
    });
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
