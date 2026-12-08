const env = require('../config/env');

class TTLCache {
  constructor(ttlSeconds = 300, maxEntries = 200) {
    this.ttlMs = ttlSeconds * 1000;
    this.maxEntries = maxEntries;
    this.store = new Map();
    this.stats = {
      hits: 0,
      misses: 0,
    };
  }

  buildKey({
    prompt,
    category,
    subject,
    difficultyLevel,
    learningStyle,
    chatbotName = '',
    provider = '',
    model = '',
  }) {
    const normalized = String(prompt || '').trim().toLowerCase().replace(/\s+/g, ' ');
    return `${provider}|${model}|${chatbotName}|${category}|${subject}|${difficultyLevel}|${learningStyle}|${normalized}`;
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) {
      this.stats.misses += 1;
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.stats.misses += 1;
      return null;
    }

    // Refresh recency for simple LRU eviction
    this.store.delete(key);
    this.store.set(key, entry);
    this.stats.hits += 1;
    return entry.value;
  }

  set(key, value) {
    if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) this.store.delete(oldestKey);
    }

    this.store.set(key, {
      value,
      expiresAt: Date.now() + this.ttlMs,
    });
  }

  getStats() {
    const total = this.stats.hits + this.stats.misses;
    return {
      size: this.store.size,
      hits: this.stats.hits,
      misses: this.stats.misses,
      hitRate: total > 0 ? Number(((this.stats.hits / total) * 100).toFixed(1)) : 0,
    };
  }

  clear() {
    this.store.clear();
  }
}

module.exports = new TTLCache(env.cacheTtlSeconds, 250);