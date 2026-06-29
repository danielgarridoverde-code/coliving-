"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.propertiesApi = void 0;
const api_client_1 = require("@/lib/api-client");
exports.propertiesApi = {
    list: () => api_client_1.apiClient.get('/properties'),
    get: (id) => api_client_1.apiClient.get(`/properties/${id}`),
    create: (input) => api_client_1.apiClient.post('/properties', input),
    update: (id, input) => api_client_1.apiClient.patch(`/properties/${id}`, input),
    listRooms: (propertyId, status) => {
        const params = new URLSearchParams();
        if (propertyId)
            params.set('property_id', propertyId);
        if (status)
            params.set('status', status);
        const qs = params.toString();
        return api_client_1.apiClient.get(`/rooms${qs ? `?${qs}` : ''}`);
    },
    getRoom: (id) => api_client_1.apiClient.get(`/rooms/${id}`),
    createRoom: (input) => api_client_1.apiClient.post('/rooms', input),
    updateRoom: (id, input) => api_client_1.apiClient.patch(`/rooms/${id}`, input),
    listSharedResources: (propertyId) => {
        const qs = propertyId ? `?property_id=${propertyId}` : '';
        return api_client_1.apiClient.get(`/shared-resources${qs}`);
    },
    listExclusiveResources: (roomId) => api_client_1.apiClient.get(`/rooms/${roomId}/exclusive-resources`),
    listPlaces: (propertyId, placeType) => {
        const params = new URLSearchParams();
        if (propertyId)
            params.set('property_id', propertyId);
        if (placeType)
            params.set('place_type', placeType);
        const qs = params.toString();
        return api_client_1.apiClient.get(`/places${qs ? `?${qs}` : ''}`);
    },
};
//# sourceMappingURL=api.js.map