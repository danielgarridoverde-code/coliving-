"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.residentNavItems = exports.adminNavGroups = void 0;
const lucide_react_1 = require("lucide-react");
exports.adminNavGroups = [
    {
        label: 'Overview',
        items: [
            { label: 'Dashboard', href: '/admin/dashboard', icon: lucide_react_1.LayoutDashboard },
            { label: 'Analytics', href: '/admin/analytics/portfolio', icon: lucide_react_1.BarChart3 },
            { label: 'Acquisition & Refi Capacity', href: '/admin/analytics/capacity', icon: lucide_react_1.TrendingUp },
        ],
    },
    {
        label: 'Portfolio',
        items: [{ label: 'Properties', href: '/admin/properties', icon: lucide_react_1.Building2 }],
    },
    {
        label: 'People',
        items: [
            { label: 'Residents', href: '/admin/residents', icon: lucide_react_1.Users },
            { label: 'Prospects', href: '/admin/prospects', icon: lucide_react_1.UserPlus },
            { label: 'Staff & Users', href: '/admin/users', icon: lucide_react_1.UserCircle },
        ],
    },
    {
        label: 'Leasing',
        items: [{ label: 'Contracts', href: '/admin/contracts', icon: lucide_react_1.FileText }],
    },
    {
        label: 'Finance',
        items: [
            { label: 'Payments', href: '/admin/finance/payments', icon: lucide_react_1.Wallet },
            { label: 'Expenses', href: '/admin/finance/expenses', icon: lucide_react_1.Wallet },
            { label: 'Deposits', href: '/admin/finance/deposits', icon: lucide_react_1.Wallet },
            { label: 'Obligations', href: '/admin/finance/obligations', icon: lucide_react_1.Wallet },
        ],
    },
    {
        label: 'Operations',
        items: [
            { label: 'Tickets', href: '/admin/operations/tickets', icon: lucide_react_1.Wrench },
            { label: 'Maintenance Orders', href: '/admin/operations/maintenance-orders', icon: lucide_react_1.Wrench },
            { label: 'Resource Bookings', href: '/admin/operations/resources', icon: lucide_react_1.CalendarRange },
        ],
    },
    {
        label: 'Compliance',
        items: [
            { label: 'Penalties', href: '/admin/compliance/penalties', icon: lucide_react_1.ShieldAlert },
            { label: 'Warnings', href: '/admin/compliance/warnings', icon: lucide_react_1.ShieldAlert },
            { label: 'Rules', href: '/admin/compliance/rules', icon: lucide_react_1.ShieldAlert },
        ],
    },
    {
        label: 'Investment',
        items: [
            { label: 'Acquisitions', href: '/admin/investment/acquisitions', icon: lucide_react_1.TrendingUp },
            { label: 'CAPEX', href: '/admin/investment/capex', icon: lucide_react_1.TrendingUp },
            { label: 'Financing', href: '/admin/investment/financing', icon: lucide_react_1.TrendingUp },
            { label: 'Valuations', href: '/admin/investment/valuations', icon: lucide_react_1.TrendingUp },
            { label: 'Sale Scenarios', href: '/admin/investment/sale-scenarios', icon: lucide_react_1.TrendingUp },
        ],
    },
    {
        label: 'Intelligence',
        items: [
            { label: 'Insights', href: '/admin/intelligence/insights', icon: lucide_react_1.Lightbulb },
            { label: 'Recommendations', href: '/admin/intelligence/recommendations', icon: lucide_react_1.Lightbulb },
            { label: 'Forecasts', href: '/admin/intelligence/forecasts', icon: lucide_react_1.Lightbulb },
        ],
    },
    {
        label: 'System',
        items: [
            { label: 'Settings', href: '/admin/settings', icon: lucide_react_1.Settings },
            { label: 'Automation Rules', href: '/admin/automation-rules', icon: lucide_react_1.Settings },
            { label: 'Notifications', href: '/admin/notifications', icon: lucide_react_1.Bell },
            { label: 'Files', href: '/admin/files', icon: lucide_react_1.Folder },
        ],
    },
];
exports.residentNavItems = [
    { label: 'Home', href: '/portal/dashboard', icon: lucide_react_1.Home },
    { label: 'Payments', href: '/portal/payments', icon: lucide_react_1.CreditCard },
    { label: 'Tickets', href: '/portal/tickets', icon: lucide_react_1.Ticket },
    { label: 'Resources', href: '/portal/resources', icon: lucide_react_1.CalendarRange },
    { label: 'Profile', href: '/portal/profile', icon: lucide_react_1.UserCircle },
];
//# sourceMappingURL=nav-config.js.map