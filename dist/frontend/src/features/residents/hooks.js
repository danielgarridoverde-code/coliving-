"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.residentKeys = void 0;
exports.useResidents = useResidents;
exports.useResidentProfile = useResidentProfile;
exports.useOwnProfile = useOwnProfile;
exports.useEmergencyContacts = useEmergencyContacts;
exports.useCreateEmergencyContact = useCreateEmergencyContact;
exports.useUpdateEmergencyContact = useUpdateEmergencyContact;
exports.useDeleteEmergencyContact = useDeleteEmergencyContact;
exports.useVehicles = useVehicles;
exports.useCreateVehicle = useCreateVehicle;
exports.useUpdateVehicle = useUpdateVehicle;
exports.useDeleteVehicle = useDeleteVehicle;
exports.useDocuments = useDocuments;
exports.useUploadDocument = useUploadDocument;
const react_query_1 = require("@tanstack/react-query");
const api_1 = require("./api");
exports.residentKeys = {
    all: (status) => ['residents', { status }],
    detail: (id) => ['residents', id],
    own: () => ['residents', 'me'],
    emergencyContacts: (id) => ['residents', id, 'emergency-contacts'],
    vehicles: (id) => ['residents', id, 'vehicles'],
    documents: (id) => ['residents', id, 'documents'],
};
function useResidents(status) {
    return (0, react_query_1.useQuery)({ queryKey: exports.residentKeys.all(status), queryFn: () => api_1.residentsApi.list(status) });
}
function useResidentProfile(id) {
    return (0, react_query_1.useQuery)({ queryKey: exports.residentKeys.detail(id), queryFn: () => api_1.residentsApi.getProfile(id), enabled: !!id });
}
/** Resident-portal self-service "Expediente" — resolves the caller's own resident record. */
function useOwnProfile() {
    return (0, react_query_1.useQuery)({ queryKey: exports.residentKeys.own(), queryFn: () => api_1.residentsApi.getOwnProfile() });
}
function useEmergencyContacts(residentId) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.residentKeys.emergencyContacts(residentId),
        queryFn: () => api_1.residentsApi.listEmergencyContacts(residentId),
        enabled: !!residentId,
    });
}
function useCreateEmergencyContact(residentId) {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (dto) => api_1.residentsApi.createEmergencyContact(residentId, dto),
        onSuccess: () => qc.invalidateQueries({ queryKey: exports.residentKeys.emergencyContacts(residentId) }),
    });
}
function useUpdateEmergencyContact(residentId) {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: ({ contactId, dto }) => api_1.residentsApi.updateEmergencyContact(residentId, contactId, dto),
        onSuccess: () => qc.invalidateQueries({ queryKey: exports.residentKeys.emergencyContacts(residentId) }),
    });
}
function useDeleteEmergencyContact(residentId) {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (contactId) => api_1.residentsApi.deleteEmergencyContact(residentId, contactId),
        onSuccess: () => qc.invalidateQueries({ queryKey: exports.residentKeys.emergencyContacts(residentId) }),
    });
}
function useVehicles(residentId) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.residentKeys.vehicles(residentId),
        queryFn: () => api_1.residentsApi.listVehicles(residentId),
        enabled: !!residentId,
    });
}
function useCreateVehicle(residentId) {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (dto) => api_1.residentsApi.createVehicle(residentId, dto),
        onSuccess: () => qc.invalidateQueries({ queryKey: exports.residentKeys.vehicles(residentId) }),
    });
}
function useUpdateVehicle(residentId) {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: ({ vehicleId, dto }) => api_1.residentsApi.updateVehicle(residentId, vehicleId, dto),
        onSuccess: () => qc.invalidateQueries({ queryKey: exports.residentKeys.vehicles(residentId) }),
    });
}
function useDeleteVehicle(residentId) {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (vehicleId) => api_1.residentsApi.deleteVehicle(residentId, vehicleId),
        onSuccess: () => qc.invalidateQueries({ queryKey: exports.residentKeys.vehicles(residentId) }),
    });
}
function useDocuments(residentId) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.residentKeys.documents(residentId),
        queryFn: () => api_1.residentsApi.listDocuments(residentId),
        enabled: !!residentId,
    });
}
function useUploadDocument(residentId) {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (dto) => api_1.residentsApi.uploadDocument(residentId, dto),
        onSuccess: () => qc.invalidateQueries({ queryKey: exports.residentKeys.documents(residentId) }),
    });
}
//# sourceMappingURL=hooks.js.map