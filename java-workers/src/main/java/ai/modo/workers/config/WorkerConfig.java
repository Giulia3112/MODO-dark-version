package ai.modo.workers.config;

/** Worker configuration resolved from environment variables (12-factor). */
public record WorkerConfig(String backendUrl, String workerToken, long pollIntervalMs) {

    public static WorkerConfig fromEnv() {
        return new WorkerConfig(
                env("MODO_BACKEND_URL", "http://localhost:4000"),
                env("MODO_WORKER_TOKEN", "dev-worker-token"),
                Long.parseLong(env("MODO_POLL_INTERVAL_MS", "5000"))
        );
    }

    private static String env(String key, String fallback) {
        String value = System.getenv(key);
        return value == null || value.isBlank() ? fallback : value;
    }
}
