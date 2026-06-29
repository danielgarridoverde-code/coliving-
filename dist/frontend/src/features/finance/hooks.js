"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.financeKeys = void 0;
exports.usePropertyReport = usePropertyReport;
exports.useRoomReport = useRoomReport;
exports.usePortfolioSnapshots = usePortfolioSnapshots;
exports.usePortfolioLatest = usePortfolioLatest;
exports.useInsights = useInsights;
exports.useSetInsightStatus = useSetInsightStatus;
exports.useRecommendations = useRecommendations;
exports.useApplyRecommendation = useApplyRecommendation;
exports.useForecasts = useForecasts;
exports.useAcquisitions = useAcquisitions;
exports.useCreateAcquisition = useCreateAcquisition;
exports.useCapex = useCapex;
exports.useCreateCapex = useCreateCapex;
exports.useFinancing = useFinancing;
exports.useCreateFinancing = useCreateFinancing;
exports.useDebtService = useDebtService;
exports.useValuations = useValuations;
exports.useCreateValuation = useCreateValuation;
exports.useSaleScenarios = useSaleScenarios;
exports.useCreateSaleScenario = useCreateSaleScenario;
exports.useUnderwritingAssumptions = useUnderwritingAssumptions;
exports.useUpdateUnderwritingAssumptions = useUpdateUnderwritingAssumptions;
exports.useCapacity = useCapacity;
const react_query_1 = require("@tanstack/react-query");
const api_1 = require("./api");
exports.financeKeys = {
    propertyReport: (id, filters = {}) => ['finance', 'property-report', id, filters],
    roomReport: (id, filters = {}) => ['finance', 'room-report', id, filters],
    portfolioSnapshots: (filters = {}) => ['finance', 'portfolio-snapshots', filters],
    portfolioLatest: () => ['finance', 'portfolio-latest'],
    insights: (status) => ['finance', 'insights', status],
    recommendations: (status) => ['finance', 'recommendations', status],
    forecasts: (scopeId, metric) => ['finance', 'forecasts', scopeId, metric],
    acquisitions: () => ['finance', 'acquisitions'],
    capex: (propertyId) => ['finance', 'capex', propertyId],
    financing: (propertyId) => ['finance', 'financing', propertyId],
    valuations: (propertyId) => ['finance', 'valuations', propertyId],
    saleScenarios: (propertyId) => ['finance', 'sale-scenarios', propertyId],
    debtService: (financingId) => ['finance', 'debt-service', financingId],
    underwritingAssumptions: () => ['finance', 'underwriting-assumptions'],
    capacity: () => ['finance', 'capacity'],
};
function usePropertyReport(propertyId, filters = {}) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.financeKeys.propertyReport(propertyId, filters),
        queryFn: () => api_1.financeApi.getPropertyReport(propertyId, filters),
        enabled: !!propertyId,
    });
}
function useRoomReport(roomId, filters = {}) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.financeKeys.roomReport(roomId, filters),
        queryFn: () => api_1.financeApi.getRoomReport(roomId, filters),
        enabled: !!roomId,
    });
}
function usePortfolioSnapshots(filters = {}) {
    return (0, react_query_1.useQuery)({ queryKey: exports.financeKeys.portfolioSnapshots(filters), queryFn: () => api_1.financeApi.getPortfolioSnapshots(filters) });
}
function usePortfolioLatest() {
    return (0, react_query_1.useQuery)({ queryKey: exports.financeKeys.portfolioLatest(), queryFn: () => api_1.financeApi.getPortfolioLatest() });
}
function useInsights(status) {
    return (0, react_query_1.useQuery)({ queryKey: exports.financeKeys.insights(status), queryFn: () => api_1.financeApi.getInsights(status) });
}
function useSetInsightStatus() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: ({ id, status }) => api_1.financeApi.setInsightStatus(id, status),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['finance', 'insights'] }),
    });
}
function useRecommendations(status) {
    return (0, react_query_1.useQuery)({ queryKey: exports.financeKeys.recommendations(status), queryFn: () => api_1.financeApi.getRecommendations(status) });
}
function useApplyRecommendation() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (id) => api_1.financeApi.applyRecommendation(id),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['finance', 'recommendations'] }),
    });
}
function useForecasts(scopeId, metric) {
    return (0, react_query_1.useQuery)({ queryKey: exports.financeKeys.forecasts(scopeId, metric), queryFn: () => api_1.financeApi.getForecasts(scopeId, metric) });
}
function useAcquisitions() {
    return (0, react_query_1.useQuery)({ queryKey: exports.financeKeys.acquisitions(), queryFn: () => api_1.financeApi.getAcquisitions() });
}
function useCreateAcquisition() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.financeApi.createAcquisition(input),
        onSuccess: () => qc.invalidateQueries({ queryKey: exports.financeKeys.acquisitions() }),
    });
}
function useCapex(propertyId) {
    return (0, react_query_1.useQuery)({ queryKey: exports.financeKeys.capex(propertyId), queryFn: () => api_1.financeApi.getCapex(propertyId) });
}
function useCreateCapex() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.financeApi.createCapex(input),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['finance', 'capex'] }),
    });
}
function useFinancing(propertyId) {
    return (0, react_query_1.useQuery)({ queryKey: exports.financeKeys.financing(propertyId), queryFn: () => api_1.financeApi.getFinancing(propertyId) });
}
function useCreateFinancing() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.financeApi.createFinancing(input),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['finance', 'financing'] }),
    });
}
function useDebtService(financingId) {
    return (0, react_query_1.useQuery)({
        queryKey: exports.financeKeys.debtService(financingId),
        queryFn: () => api_1.financeApi.getDebtService(financingId),
        enabled: !!financingId,
    });
}
function useValuations(propertyId) {
    return (0, react_query_1.useQuery)({ queryKey: exports.financeKeys.valuations(propertyId), queryFn: () => api_1.financeApi.getValuations(propertyId), enabled: !!propertyId });
}
function useCreateValuation(propertyId) {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.financeApi.createValuation(propertyId, input),
        onSuccess: () => qc.invalidateQueries({ queryKey: exports.financeKeys.valuations(propertyId) }),
    });
}
function useSaleScenarios(propertyId) {
    return (0, react_query_1.useQuery)({ queryKey: exports.financeKeys.saleScenarios(propertyId), queryFn: () => api_1.financeApi.getSaleScenarios(propertyId), enabled: !!propertyId });
}
function useCreateSaleScenario(propertyId) {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.financeApi.createSaleScenario(propertyId, input),
        onSuccess: () => qc.invalidateQueries({ queryKey: exports.financeKeys.saleScenarios(propertyId) }),
    });
}
function useUnderwritingAssumptions() {
    return (0, react_query_1.useQuery)({ queryKey: exports.financeKeys.underwritingAssumptions(), queryFn: () => api_1.financeApi.getUnderwritingAssumptions() });
}
function useUpdateUnderwritingAssumptions() {
    const qc = (0, react_query_1.useQueryClient)();
    return (0, react_query_1.useMutation)({
        mutationFn: (input) => api_1.financeApi.updateUnderwritingAssumptions(input),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: exports.financeKeys.underwritingAssumptions() });
            qc.invalidateQueries({ queryKey: exports.financeKeys.capacity() });
        },
    });
}
function useCapacity() {
    return (0, react_query_1.useQuery)({ queryKey: exports.financeKeys.capacity(), queryFn: () => api_1.financeApi.getCapacity() });
}
//# sourceMappingURL=hooks.js.map