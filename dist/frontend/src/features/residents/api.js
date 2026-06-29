"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.residentsApi = exports.RESIDENT_DOCUMENT_CATEGORIES = void 0;
const api_client_1 = require("@/lib/api-client");
exports.RESIDENT_DOCUMENT_CATEGORIES = [
    'GOVERNMENT_ID',
    'PASSPORT',
    'VISA',
    'PROOF_OF_INCOME',
    'INSURANCE',
    'EMERGENCY_DOCUMENTATION',
    'UNCATEGORIZED',
];
exports.residentsApi = {
    list: (status) => {
        const qs = status ? `?status=${status}` : '';
        return api_client_1.apiClient.get(`/residents${qs}`);
    },
    getProfile: (id) => api_client_1.apiClient.get(`/residents/${id}`),
    getOwnProfile: () => api_client_1.apiClient.get(`/residents/me`),
    listEmergencyContacts: (residentId) => api_client_1.apiClient.get(`/residents/${residentId}/emergency-contacts`),
    createEmergencyContact: (residentId, dto) => api_client_1.apiClient.post(`/residents/${residentId}/emergency-contacts`, dto),
    updateEmergencyContact: (residentId, contactId, dto) => api_client_1.apiClient.patch(`/residents/${residentId}/emergency-contacts/${contactId}`, dto),
    deleteEmergencyContact: (residentId, contactId) => api_client_1.apiClient.delete(`/residents/${residentId}/emergency-contacts/${contactId}`),
    listVehicles: (residentId) => api_client_1.apiClient.get(`/residents/${residentId}/vehicles`),
    createVehicle: (residentId, dto) => api_client_1.apiClient.post(`/residents/${residentId}/vehicles`, dto),
    updateVehicle: (residentId, vehicleId, dto) => api_client_1.apiClient.patch(`/residents/${residentId}/vehicles/${vehicleId}`, dto),
    deleteVehicle: (residentId, vehicleId) => api_client_1.apiClient.delete(`/residents/${residentId}/vehicles/${vehicleId}`),
    listDocuments: (residentId) => api_client_1.apiClient.get(`/residents/${residentId}/documents`),
    uploadDocument: (residentId, dto) => api_client_1.apiClient.post(`/residents/${residentId}/documents`, dto),
};
//# sourceMappingURL=api.js.map