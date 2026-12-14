'use strict';
// Local interface only: no storage, network, timestamps, or user identifiers.
Object.defineProperty(window, 'BunManageAnalytics', {
  value: Object.freeze({ emit(_eventName) { return false; } }),
});
