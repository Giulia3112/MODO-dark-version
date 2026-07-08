package ai.modo.workers;

import ai.modo.workers.config.WorkerConfig;
import ai.modo.workers.queue.BackendQueueClient;
import ai.modo.workers.processors.TranscriptProcessor;
import ai.modo.workers.processors.EconomicSyncProcessor;

/**
 * MODO async worker entrypoint.
 *
 * Polls the backend job queue and dispatches to processors. In production this
 * becomes a proper consumer (RabbitMQ/SQS/Kafka); the poll loop keeps the MVP
 * dependency-free while preserving the same processor contract.
 *
 * Run: mvn package && java -jar target/modo-workers-0.1.0.jar
 */
public final class WorkerApplication {

    public static void main(String[] args) throws InterruptedException {
        WorkerConfig config = WorkerConfig.fromEnv();
        BackendQueueClient queue = new BackendQueueClient(config);

        TranscriptProcessor transcriptProcessor = new TranscriptProcessor();
        EconomicSyncProcessor economicProcessor = new EconomicSyncProcessor();

        System.out.println("[modo-worker] started — polling " + config.backendUrl());

        while (true) {
            try {
                var job = queue.nextJob();
                if (job == null) {
                    Thread.sleep(config.pollIntervalMs());
                    continue;
                }
                System.out.println("[modo-worker] job " + job.id() + " kind=" + job.kind());
                boolean ok = switch (job.kind()) {
                    case "transcript_analysis" -> transcriptProcessor.process(job);
                    case "economic_sync" -> economicProcessor.process(job);
                    default -> {
                        System.out.println("[modo-worker] unknown kind, skipping: " + job.kind());
                        yield true;
                    }
                };
                queue.complete(job.id(), !ok);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw e;
            } catch (Exception e) {
                System.err.println("[modo-worker] error: " + e.getMessage());
                Thread.sleep(config.pollIntervalMs());
            }
        }
    }

    private WorkerApplication() {}
}
