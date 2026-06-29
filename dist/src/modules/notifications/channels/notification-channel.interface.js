"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SmsChannelAdapter = exports.EmailChannelAdapter = exports.AppChannelAdapter = void 0;
/** Stand-in adapters — log only. Replace with real SMS/Email providers. */
class AppChannelAdapter {
    async send() {
        return true; // in-app notifications are "delivered" by virtue of the row existing
    }
}
exports.AppChannelAdapter = AppChannelAdapter;
class EmailChannelAdapter {
    async send(to) {
        console.log(`[email] -> user ${to.userId}: ${to.title}`);
        return true;
    }
}
exports.EmailChannelAdapter = EmailChannelAdapter;
class SmsChannelAdapter {
    async send(to) {
        console.log(`[sms] -> user ${to.userId}: ${to.title}`);
        return true;
    }
}
exports.SmsChannelAdapter = SmsChannelAdapter;
//# sourceMappingURL=notification-channel.interface.js.map