if (!global.rateLimitStore) {
  global.rateLimitStore = new Map();
}
const store = global.rateLimitStore;
export default store;