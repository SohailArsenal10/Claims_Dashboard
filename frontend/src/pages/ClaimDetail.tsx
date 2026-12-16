import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useClaims } from '../contexts/ClaimsContext';
import { claimsApi } from '../services/api';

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

interface UpdateClaim {
  status?: string;
  description?: string;
  estimatedLoss?: number;
  reservedAmount?: number;
  assignedTo?: string;
}

const ClaimDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { claims, getClaimById, updateClaim, error, uploadDocument, getDocuments, deleteDocument } = useClaims();
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<UpdateClaim>({});
  const [localClaim, setLocalClaim] = useState<Claim | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [uploading, setUploading] = useState(false);
  const [fileDescription, setFileDescription] = useState('');
  const [fileType, setFileType] = useState('Other');

  const claim = localClaim || claims.find((c) => c.id === parseInt(id || '0'));

  useEffect(() => {
    if (id && !claim) {
      // If claim not in context, fetch it individually
      getClaimById(parseInt(id)).then((fetchedClaim) => {
        setLocalClaim(fetchedClaim);
      }).catch(() => {
        // Error is handled by the context
      });
    }
  }, [id, claim, getClaimById]);

  useEffect(() => {
    if (claim) {
      getDocuments(claim.id).then(setDocuments).catch(() => {
        // Error is handled by the context
      });
    }
  }, [claim]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !claim) return;

    try {
      setUploading(true);
      await uploadDocument(claim.id, file, fileDescription || undefined, fileType);
      // Refresh documents
      const updatedDocs = await getDocuments(claim.id);
      setDocuments(updatedDocs);
      setFileDescription('');
      setFileType('Other');
      e.target.value = ''; // Reset file input
      alert('Document uploaded successfully!');
    } catch (err: any) {
      console.error('Failed to upload document:', err);
      const errorMessage = err?.response?.data || err?.message || 'Server error - please try again later';
      alert(`Upload failed: ${errorMessage}`);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (documentId: number, fileName: string) => {
    try {
      const blob = await claimsApi.downloadDocument(documentId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Failed to download document:', err);
    }
  };

  const handleDeleteDocument = async (documentId: number) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;

    try {
      await deleteDocument(documentId);
      setDocuments((prev) => prev.filter((doc) => doc.id !== documentId));
    } catch (err) {
      console.error('Failed to delete document:', err);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const isImage = (fileType: string) => {
    return ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.tif'].includes(fileType.toLowerCase());
  };

  const handleEdit = () => {
    setEditForm({
      status: claim?.status,
      description: claim?.description,
      estimatedLoss: claim?.estimatedLoss,
      reservedAmount: claim?.reservedAmount,
      assignedTo: claim?.assignedTo,
    });
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (!claim) return;
    try {
      await updateClaim(claim.id, editForm);
      // Refresh claim data to show updated status
      const updatedClaim = await getClaimById(claim.id);
      setLocalClaim(updatedClaim);
      setIsEditing(false);
      alert('Claim updated successfully!');
    } catch (err: any) {
      console.error('Failed to update claim:', err);
      const errorMessage = err?.response?.data || err?.message || 'Failed to update claim';
      alert(`Update failed: ${errorMessage}`);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditForm({});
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

  if (!claim) {
    return (
      <div className="p-6">
        <div className="text-gray-600">Claim not found</div>
        <button
          onClick={() => navigate('/')}
          className="mt-4 text-blue-600 hover:text-blue-900"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <button
            onClick={() => navigate('/')}
            className="text-blue-600 hover:text-blue-900 mb-2 inline-block"
          >
            ← Back to Dashboard
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Claim Details</h1>
        </div>
        {!isEditing ? (
          <button
            onClick={handleEdit}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            Edit Claim
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={handleSave}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
            >
              Save
            </button>
            <button
              onClick={handleCancel}
              className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Claim Information */}
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Claim Information</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Claim Number</label>
              <p className="mt-1 text-sm text-gray-900">{claim.claimNumber}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Status</label>
              {isEditing ? (
                <select
                  value={editForm.status || claim.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2"
                >
                  <option value="Submitted">Submitted</option>
                  <option value="UnderReview">Under Review</option>
                  <option value="Investigation">Investigation</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                  <option value="Settled">Settled</option>
                  <option value="Closed">Closed</option>
                </select>
              ) : (
                <div className="mt-1">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(claim.status)}`}>
                    {claim.status}
                  </span>
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Type</label>
              <p className="mt-1 text-sm text-gray-900">{claim.type}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Incident Date</label>
              <p className="mt-1 text-sm text-gray-900">{new Date(claim.incidentDate).toLocaleDateString()}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Reported Date</label>
              <p className="mt-1 text-sm text-gray-900">{new Date(claim.reportedDate).toLocaleDateString()}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Description</label>
              {isEditing ? (
                <textarea
                  value={editForm.description || claim.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  rows={4}
                  className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              ) : (
                <p className="mt-1 text-sm text-gray-900">{claim.description}</p>
              )}
            </div>
          </div>
        </div>

        {/* Financial Information */}
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Financial Information</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Estimated Loss</label>
              {isEditing ? (
                <input
                  type="number"
                  value={editForm.estimatedLoss || claim.estimatedLoss}
                  onChange={(e) => setEditForm({ ...editForm, estimatedLoss: parseFloat(e.target.value) })}
                  className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              ) : (
                <p className="mt-1 text-sm text-gray-900">${claim.estimatedLoss.toLocaleString()}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Reserved Amount</label>
              {isEditing ? (
                <input
                  type="number"
                  value={editForm.reservedAmount ?? claim.reservedAmount ?? ''}
                  onChange={(e) => setEditForm({ ...editForm, reservedAmount: parseFloat(e.target.value) || undefined })}
                  className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              ) : (
                <p className="mt-1 text-sm text-gray-900">
                  {claim.reservedAmount ? `$${claim.reservedAmount.toLocaleString()}` : 'Not set'}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Assigned To</label>
              {isEditing ? (
                <input
                  type="text"
                  value={editForm.assignedTo || claim.assignedTo}
                  onChange={(e) => setEditForm({ ...editForm, assignedTo: e.target.value })}
                  className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              ) : (
                <p className="mt-1 text-sm text-gray-900">{claim.assignedTo}</p>
              )}
            </div>
          </div>
        </div>

        {/* Policy Information */}
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Policy Information</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Policy Number</label>
              <p className="mt-1 text-sm text-gray-900">{claim.policyNumber}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Policy Holder</label>
              <p className="mt-1 text-sm text-gray-900">{claim.policyHolderName}</p>
            </div>
          </div>
        </div>

        {/* Statistics */}
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Statistics</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-sm text-gray-600">Claimants</p>
              <p className="text-2xl font-bold text-blue-600">{claim.claimantCount}</p>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <p className="text-sm text-gray-600">Documents</p>
              <p className="text-2xl font-bold text-green-600">{claim.documentCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Documents */}
      <div className="mt-6 bg-white shadow rounded-lg p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Documents</h2>
        
        {/* Upload Section - Only visible when editing */}
        {isEditing && (
          <div className="mb-6 p-4 border border-gray-200 rounded-lg">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Upload Document</label>
                <input
                  type="file"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
                <p className="text-xs text-gray-500 mt-1">Max file size: 10MB | Total per claim: 50MB</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description (Optional)</label>
                  <input
                    type="text"
                    value={fileDescription}
                    onChange={(e) => setFileDescription(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    placeholder="Document description..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Document Type</label>
                  <select
                    value={fileType}
                    onChange={(e) => setFileType(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  >
                    <option value="PoliceReport">Police Report</option>
                    <option value="Photo">Photo</option>
                    <option value="Estimate">Estimate</option>
                    <option value="Invoice">Invoice</option>
                    <option value="MedicalReport">Medical Report</option>
                    <option value="Correspondence">Correspondence</option>
                    <option value="Contract">Contract</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Documents List */}
        {documents.length === 0 ? (
          <p className="text-gray-500 text-center py-4">No documents uploaded yet</p>
        ) : (
          <div className="space-y-3">
            {documents.map((doc) => (
              <div key={doc.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                <div className="flex items-center space-x-3">
                  {isImage(doc.fileType) ? (
                    <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                      <span className="text-2xl">📷</span>
                    </div>
                  ) : (
                    <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                      <span className="text-2xl">📄</span>
                    </div>
                  )}
                  <div>
                    <p className="font-medium text-gray-900">{doc.fileName}</p>
                    <p className="text-sm text-gray-500">
                      {formatFileSize(doc.fileSize)} • {doc.type} • {new Date(doc.uploadedAt).toLocaleDateString()}
                    </p>
                    {doc.description && (
                      <p className="text-sm text-gray-600">{doc.description}</p>
                    )}
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleDownload(doc.id, doc.fileName)}
                    className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
                  >
                    Download
                  </button>
                  <button
                    onClick={() => handleDeleteDocument(doc.id)}
                    disabled={!isEditing}
                    className={`px-3 py-1 text-white text-sm rounded ${
                      isEditing
                        ? 'bg-red-600 hover:bg-red-700'
                        : 'bg-gray-400 cursor-not-allowed'
                    }`}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Timestamps */}
      <div className="mt-6 bg-white shadow rounded-lg p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Timestamps</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-gray-600">Created At</label>
            <p className="text-gray-900">{new Date(claim.createdAt).toLocaleString()}</p>
          </div>
          <div>
            <label className="block text-gray-600">Updated At</label>
            <p className="text-gray-900">{new Date(claim.updatedAt).toLocaleString()}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClaimDetail;
