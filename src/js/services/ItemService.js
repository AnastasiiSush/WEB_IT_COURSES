import { api } from "../api/http.js";
import { requestCache } from "../core/cache.js";
import { cleanParams, stableStringify } from "../core/utils.js";

/**
 * Generic CRUD service for one json-server collection.
 * GET requests are cached; writes invalidate the collection's cache entries.
 */
export class ItemService {
  constructor(resource, { http = api, cache = requestCache } = {}) {
    this.resource = resource;
    this.http = http;
    this.cache = cache;
  }

  cacheKey(suffix, params = {}) {
    return `${this.resource}${suffix}|${stableStringify(params)}`;
  }

  async cachedGet(url, params, { force = false } = {}) {
    const key = this.cacheKey(url.slice(this.resource.length), params);
    if (!force) {
      const cached = this.cache.get(key);
      if (cached !== undefined) {
        return cached;
      }
    }

    const response = await this.http.get(url, { params });
    const totalHeader = response.headers["x-total-count"];
    const result = {
      data: response.data,
      total: totalHeader === undefined ? null : Number(totalHeader),
    };
    this.cache.set(key, result);
    return result;
  }

  /** @returns {Promise<{ items: object[], total: number }>} */
  async list(params = {}, options = {}) {
    const clean = cleanParams(params);
    const { data, total } = await this.cachedGet(this.resource, clean, options);
    return { items: data, total: total ?? data.length };
  }

  async getById(id, options = {}) {
    const { data } = await this.cachedGet(`${this.resource}/${encodeURIComponent(id)}`, {}, options);
    return data;
  }

  async create(payload) {
    const { data } = await this.http.post(this.resource, payload);
    this.cache.invalidate(this.resource);
    return data;
  }

  async update(id, patch) {
    const { data } = await this.http.patch(`${this.resource}/${encodeURIComponent(id)}`, patch);
    this.cache.invalidate(this.resource);
    return data;
  }
}
