package ai.modo.workers.processors;

import ai.modo.workers.queue.BackendQueueClient.Job;

/**
 * Scheduled sync of external economic sources (IBGE, BCB, news providers).
 * Placeholder: real implementation will fetch, normalize and store series
 * for the Economic Digital Twin.
 */
public final class EconomicSyncProcessor {

    public boolean process(Job job) {
        System.out.println("[economic-sync] placeholder — would sync IBGE/BCB/news series");
        return true;
    }
}
