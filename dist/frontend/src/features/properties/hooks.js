"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.propertyKeys = void 0;
exports.useProperties = useProperties;
exports.useProperty = useProperty;
exports.useCreateProperty = useCreateProperty;
exports.useUpdateProperty = useUpdateProperty;
exports.useRooms = useRooms;
exports.useRoom = useRoom;
exports.useCreateRoom = useCreateRoom;
exports.useUpdateRoom = useUpdateRoom;
exports.useSharedResources = useSharedResources;
exports.useExclusiveResources = useExclusiveResources;
exports.usePlaces = usePlaces;
const react_query_1 = require("@tanstack/react-query");
const api_1 = require("./api");
exports.propertyKeys = {
    all: ['properties'],
    detail: (id) => ['properties', id],
    rooms: (propertyId) => ['rooms', { propertyId }],
    room: (id) => ['rooms', 'detail', id],
    sharedResources: (propertyId) => ['shared-resources', { propertyId }],
    exclusiveResources: (roomId) => ['exclusive-resources', roomId],
    places: (propertyId, placeType) => ['places', { propertyId, placeType }],
};
function useProperties() {
    return (0, react_query_1.useQuery)({ queryKey: exports.propertyKeys.all, queryFn: api_1.propertiesApi.list });
}
function useProperty(id) {
    return (0, react_query_1.useQuery)({ queryKey: exports.propertyKeys.detail(id), queryFn: () => api_1.propertiesApi.get(id), enabled: !!id });
}
function useCreateProperty() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.propertiesApi.create(input),
        onSuccess: () => qc.invalidateQueries({ queryKey: exports.propertyKeys.all }),
    });
}
function useUpdateProperty(id) {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.propertiesApi.update(id, input),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: exports.propertyKeys.detail(id) });
            qc.invalidateQueries({ queryKey: exports.propertyKeys.all });
        },
    });
}
function useRooms(propertyId, status) {
    return (0, react_query_1.useQuery)({
        queryKey: [...exports.propertyKeys.rooms(propertyId), status],
        queryFn: () => api_1.propertiesApi.listRooms(propertyId, status),
        enabled: !!propertyId,
    });
}
function useRoom(id) {
    return (0, react_query_1.useQuery)({ queryKey: exports.propertyKeys.room(id), queryFn: () => api_1.propertiesApi.getRoom(id), enabled: !!id });
}
function useCreateRoom(propertyId) {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.propertiesApi.createRoom(input),
        onSuccess: () => qc.invalidateQueries({ queryKey: exports.propertyKeys.rooms(propertyId) }),
    });
}
function useUpdateRoom(id, propertyId) {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.propertiesApi.updateRoom(id, input),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: exports.propertyKeys.room(id) });
            qc.invalidateQueries({ queryKey: exports.propertyKeys.rooms(propertyId) });
        },
    });
}
function useSharedResources(propertyId) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.propertyKeys.sharedResources(propertyId),
        queryFn: () => api_1.propertiesApi.listSharedResources(propertyId),
        enabled: !!propertyId,
    });
}
function useExclusiveResources(roomId) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.propertyKeys.exclusiveResources(roomId),
        queryFn: () => api_1.propertiesApi.listExclusiveResources(roomId),
        enabled: !!roomId,
    });
}
function usePlaces(propertyId, placeType) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.propertyKeys.places(propertyId, placeType),
        queryFn: () => api_1.propertiesApi.listPlaces(propertyId, placeType),
        enabled: !!propertyId,
    });
}
//# sourceMappingURL=hooks.js.map