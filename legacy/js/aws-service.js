/**
 * Smart Bin - AWS Cloud Service Integration
 * Connects to AWS API Gateway, Lambda, and DynamoDB
 */

class AWSService {
  constructor() {
    this.storageKeyConfig = "smartbin_aws_config";
    this.storageKeyQueue = "smartbin_aws_offline_queue";
    this.config = this.loadConfig();
    this.isOnline = navigator.onLine;
    this.lastPingStatus = false;
    this.lastPingTime = null;

    window.addEventListener("online", () => {
      this.isOnline = true;
      this.triggerAutoSync();
    });
    window.addEventListener("offline", () => {
      this.isOnline = false;
    });
  }

  loadConfig() {
    const saved = localStorage.getItem(this.storageKeyConfig);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Error loading AWS config:", e);
      }
    }
    return {
      enabled: false,
      endpoint: "", // e.g. https://abc12345.execute-api.us-east-1.amazonaws.com/prod
      region: "us-east-1",
      apiKey: "",
      syncMode: "hybrid", // hybrid (local + cloud), cloud_only, or mock_cloud
      lastSyncTimestamp: null,
      autoSync: true
    };
  }

  saveConfig(newConfig) {
    this.config = { ...this.config, ...newConfig };
    localStorage.setItem(this.storageKeyConfig, JSON.stringify(this.config));
    return this.config;
  }

  /**
   * Test connection to configured AWS API Gateway endpoint
   */
  async testConnection(customEndpoint = null, customApiKey = null) {
    const endpoint = (customEndpoint !== null ? customEndpoint : this.config.endpoint).trim().replace(/\/$/, "");
    const apiKey = customApiKey !== null ? customApiKey : this.config.apiKey;

    if (!endpoint) {
      return {
        success: false,
        status: "EMPTY_ENDPOINT",
        message: "No AWS API Gateway endpoint provided. Please enter a valid URL."
      };
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 7000);

      const headers = {
        "Content-Type": "application/json"
      };
      if (apiKey) {
        headers["x-api-key"] = apiKey;
      }

      // Try GET /health or fallback to /
      const targetUrl = `${endpoint}/health`;
      const response = await fetch(targetUrl, {
        method: "GET",
        headers,
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json().catch(() => ({}));
        this.lastPingStatus = true;
        this.lastPingTime = new Date().toISOString();
        return {
          success: true,
          status: response.status,
          message: "Successfully connected to AWS Cloud API Gateway!",
          serverData: data
        };
      } else {
        return {
          success: false,
          status: response.status,
          message: `AWS Gateway responded with status: ${response.status} (${response.statusText})`
        };
      }
    } catch (err) {
      if (err.name === "AbortError") {
        return {
          success: false,
          status: "TIMEOUT",
          message: "Connection timed out after 7 seconds. Check your AWS API Gateway URL and CORS settings."
        };
      }
      return {
        success: false,
        status: "NETWORK_ERROR",
        message: `Failed to reach AWS endpoint: ${err.message}. Ensure CORS is enabled on API Gateway.`
      };
    }
  }

  /**
   * Send disposal record to AWS Cloud (DynamoDB SmartBinDisposals table)
   */
  async recordDisposalToCloud(record, currentUser) {
    // If not enabled or no endpoint, queue for local sync
    if (!this.config.enabled || !this.config.endpoint) {
      this.enqueueForSync({ type: "DISPOSAL", payload: { record, user: currentUser }, createdAt: new Date().toISOString() });
      return {
        synced: false,
        offline: true,
        reason: "AWS Cloud sync not configured or disabled"
      };
    }

    try {
      const endpoint = this.config.endpoint.trim().replace(/\/$/, "");
      const headers = { "Content-Type": "application/json" };
      if (this.config.apiKey) headers["x-api-key"] = this.config.apiKey;

      const payload = {
        action: "record_disposal",
        userId: currentUser.id,
        userEmail: currentUser.email,
        recordId: record.id,
        binId: record.binId,
        binName: record.binName,
        itemCategory: record.category,
        itemName: record.itemName,
        pointsAwarded: record.points,
        co2SavedKg: record.co2SavedKg,
        timestamp: record.timestamp,
        newTotalPoints: currentUser.points + record.points
      };

      const response = await fetch(`${endpoint}/disposal`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const result = await response.json().catch(() => ({}));
        return { synced: true, awsId: result.awsId || record.id, message: "Synced to AWS DynamoDB" };
      } else {
        throw new Error(`AWS Server returned ${response.status}`);
      }
    } catch (err) {
      console.warn("Could not sync directly to AWS Cloud, queueing offline:", err);
      this.enqueueForSync({ type: "DISPOSAL", payload: { record, user: currentUser }, createdAt: new Date().toISOString() });
      return { synced: false, offline: true, error: err.message };
    }
  }

  /**
   * Sync reward redemption to AWS Cloud (DynamoDB SmartBinRedemptions)
   */
  async recordRedemptionToCloud(redemptionRecord, currentUser) {
    if (!this.config.enabled || !this.config.endpoint) {
      this.enqueueForSync({ type: "REDEMPTION", payload: { redemption: redemptionRecord, user: currentUser }, createdAt: new Date().toISOString() });
      return { synced: false, offline: true };
    }

    try {
      const endpoint = this.config.endpoint.trim().replace(/\/$/, "");
      const headers = { "Content-Type": "application/json" };
      if (this.config.apiKey) headers["x-api-key"] = this.config.apiKey;

      const payload = {
        action: "redeem_reward",
        userId: currentUser.id,
        voucherCode: redemptionRecord.voucherCode,
        sponsorId: redemptionRecord.sponsorId,
        sponsorName: redemptionRecord.sponsorName,
        rewardTitle: redemptionRecord.rewardTitle,
        pointsDeducted: redemptionRecord.cost,
        timestamp: redemptionRecord.timestamp,
        remainingPoints: currentUser.points - redemptionRecord.cost
      };

      const response = await fetch(`${endpoint}/redeem`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        return { synced: true, message: "Redemption registered on AWS DynamoDB" };
      } else {
        throw new Error(`AWS HTTP ${response.status}`);
      }
    } catch (err) {
      this.enqueueForSync({ type: "REDEMPTION", payload: { redemption: redemptionRecord, user: currentUser }, createdAt: new Date().toISOString() });
      return { synced: false, offline: true, error: err.message };
    }
  }

  /**
   * Sync User Profile & Points ledger to AWS (DynamoDB SmartBinUsers)
   */
  async syncUserToCloud(user) {
    if (!this.config.enabled || !this.config.endpoint) return { synced: false };

    try {
      const endpoint = this.config.endpoint.trim().replace(/\/$/, "");
      const headers = { "Content-Type": "application/json" };
      if (this.config.apiKey) headers["x-api-key"] = this.config.apiKey;

      const response = await fetch(`${endpoint}/user`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          userId: user.id,
          name: user.name,
          email: user.email,
          points: user.points,
          co2SavedKg: user.co2SavedKg,
          itemsRecycled: user.itemsRecycled,
          tier: user.tier,
          lastActive: new Date().toISOString()
        })
      });

      return { synced: response.ok };
    } catch (e) {
      return { synced: false, error: e.message };
    }
  }

  /**
   * Offline Sync Queue Management
   */
  getQueue() {
    try {
      return JSON.parse(localStorage.getItem(this.storageKeyQueue)) || [];
    } catch (e) {
      return [];
    }
  }

  enqueueForSync(item) {
    const queue = this.getQueue();
    queue.push(item);
    localStorage.setItem(this.storageKeyQueue, JSON.stringify(queue));
    this.updateQueueBadge();
  }

  clearQueue() {
    localStorage.removeItem(this.storageKeyQueue);
    this.updateQueueBadge();
  }

  async flushQueue(onProgress) {
    const queue = this.getQueue();
    if (queue.length === 0) return { processed: 0, failed: 0 };

    if (!this.config.enabled || !this.config.endpoint) {
      return { processed: 0, failed: queue.length, message: "AWS Cloud is not configured or disabled." };
    }

    let processed = 0;
    let failed = 0;
    const remaining = [];

    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      try {
        if (item.type === "DISPOSAL") {
          const res = await this.recordDisposalToCloud(item.payload.record, item.payload.user);
          if (res.synced) processed++;
          else remaining.push(item);
        } else if (item.type === "REDEMPTION") {
          const res = await this.recordRedemptionToCloud(item.payload.redemption, item.payload.user);
          if (res.synced) processed++;
          else remaining.push(item);
        }
      } catch (err) {
        remaining.push(item);
        failed++;
      }
      if (onProgress) onProgress(i + 1, queue.length);
    }

    localStorage.setItem(this.storageKeyQueue, JSON.stringify(remaining));
    this.updateQueueBadge();
    return { processed, failed: remaining.length };
  }

  triggerAutoSync() {
    if (this.config.enabled && this.config.autoSync && this.config.endpoint) {
      this.flushQueue();
    }
  }

  updateQueueBadge() {
    const count = this.getQueue().length;
    const badge = document.getElementById("aws-pending-count");
    if (badge) {
      badge.textContent = count > 0 ? `${count} pending` : "";
      badge.style.display = count > 0 ? "inline-flex" : "none";
    }
  }
}

// Global AWS service instance
window.awsService = new AWSService();
