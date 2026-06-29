"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cn = cn;
exports.formatMoney = formatMoney;
exports.formatDate = formatDate;
const clsx_1 = require("clsx");
const tailwind_merge_1 = require("tailwind-merge");
function cn(...inputs) {
    return (0, tailwind_merge_1.twMerge)((0, clsx_1.clsx)(inputs));
}
function formatMoney(amount, currency = 'USD') {
    const value = typeof amount === 'string' ? Number(amount) : amount;
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);
}
function formatDate(date) {
    const d = typeof date === 'string' ? new Date(date) : date;
    return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(d);
}
//# sourceMappingURL=utils.js.map