"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.financeApi = exports.VALUATION_SOURCES = exports.FINANCING_TYPES = exports.CAPEX_CATEGORIES = void 0;
const api_client_1 = require("@/lib/api-client");
function toQuery(params) {
    const usp = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value)
            usp.set(key, value);
    });
    const qs = usp.toString();
    return qs ? `?${qs}` : '';
}
exports.CAPEX_CATEGORIES = ['STRUCTURAL', 'SYSTEMS', 'FURNITURE', 'APPLIANCES', 'OTHER'];
exports.FINANCING_TYPES = ['MORTGAGE', 'HELOC', 'PRIVATE', 'SELLER_FINANCING', 'REFI'];
exports.VALUATION_SOURCES = ['APPRAISAL', 'MARKET_ESTIMATE', 'AVM', 'MANUAL', 'SALE_OFFER'];
exports.financeApi = {
    getPropertyReport: (propertyId, filters = {}) => api_client_1.apiClient.get(`/reports/properties/${propertyId}${toQuery(filters)}`),
    getRoomReport: (roomId, filters = {}) => api_client_1.apiClient.get(`/reports/rooms/${roomId}${toQuery(filters)}`),
    getPortfolioSnapshots: (filters = {}) => api_client_1.apiClient.get(`/portfolio/snapshots${toQuery(filters)}`),
    getPortfolioLatest: () => api_client_1.apiClient.get('/portfolio/latest'),
    getInsights: (status) => api_client_1.apiClient.get(`/insights${toQuery({ status })}`),
    setInsightStatus: (id, status) => api_client_1.apiClient.patch(`/insights/${id}/status`, { status }),
    getRecommendations: (status) => api_client_1.apiClient.get(`/recommendations${toQuery({ status })}`),
    applyRecommendation: (id) => api_client_1.apiClient.post(`/recommendations/${id}/apply`),
    getForecasts: (scopeId, metric) => api_client_1.apiClient.get(`/forecasts${toQuery({ scope_id: scopeId, metric })}`),
    getAcquisitions: () => api_client_1.apiClient.get('/acquisitions'),
    createAcquisition: (input) => api_client_1.apiClient.post('/acquisitions', input),
    getCapex: (propertyId) => api_client_1.apiClient.get(`/capex${toQuery({ property_id: propertyId })}`),
    createCapex: (input) => api_client_1.apiClient.post('/capex', input),
    getFinancing: (propertyId) => api_client_1.apiClient.get(`/financing${toQuery({ property_id: propertyId })}`),
    createFinancing: (input) => api_client_1.apiClient.post('/financing', input),
    getDebtService: (financingId) => api_client_1.apiClient.get(`/financing/${financingId}/debt-service`),
    getValuations: (propertyId) => api_client_1.apiClient.get(`/properties/${propertyId}/valuations`),
    createValuation: (propertyId, input) => api_client_1.apiClient.post('/valuations', { property_id: propertyId, ...input }),
    getSaleScenarios: (propertyId) => api_client_1.apiClient.get(`/properties/${propertyId}/sale-scenarios`),
    createSaleScenario: (propertyId, input) => api_client_1.apiClient.post('/sale-scenarios', { property_id: propertyId, ...input }),
    getUnderwritingAssumptions: () => api_client_1.apiClient.get('/underwriting/assumptions'),
    updateUnderwritingAssumptions: (input) => api_client_1.apiClient.patch('/underwriting/assumptions', input),
    getCapacity: () => api_client_1.apiClient.get('/underwriting/capacity'),
};
//# sourceMappingURL=api.js.map