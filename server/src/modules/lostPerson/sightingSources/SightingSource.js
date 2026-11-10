/**
 * Abstract Base Class: SightingSource
 * Pluggable contract for all sighting ingestion channels.
 */

class SightingSource {
  /**
   * @param {string} sourceType - String enum from SIGHTING_SOURCE_TYPE
   */
  constructor(sourceType) {
    if (new.target === SightingSource) {
      throw new TypeError('Cannot construct SightingSource abstract instances directly.');
    }
    this.sourceType = sourceType;
  }

  /**
   * Returns the sighting source type enum value.
   * @returns {string}
   */
  getSourceType() {
    return this.sourceType;
  }

  /**
   * Ingests sighting payload and produces candidate matches against the database.
   *
   * @param {object} payload - Source-specific payload
   * @returns {Promise<{ probeEmbedding: Array<number>, candidates: Array<object> }>}
   */
  async prepareMatching(payload) {
    throw new Error('Method prepareMatching() must be implemented by subclass.');
  }
}

module.exports = SightingSource;

