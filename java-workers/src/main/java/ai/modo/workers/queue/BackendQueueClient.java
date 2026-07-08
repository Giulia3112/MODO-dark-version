package ai.modo.workers.queue;

import ai.modo.workers.config.WorkerConfig;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

/** Thin HTTP client for the backend job queue endpoints. */
public final class BackendQueueClient {

    public record Job(String id, String kind, JsonNode payload) {}

    private final WorkerConfig config;
    private final HttpClient http = HttpClient.newHttpClient();
    private final ObjectMapper mapper = new ObjectMapper();

    public BackendQueueClient(WorkerConfig config) {
        this.config = config;
    }

    public Job nextJob() throws Exception {
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(config.backendUrl() + "/api/worker/jobs/next"))
                .header("x-worker-token", config.workerToken())
                .GET()
                .build();
        HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() != 200) {
            throw new IllegalStateException("queue returned " + response.statusCode());
        }
        JsonNode node = mapper.readTree(response.body());
        if (node == null || node.isNull()) return null;
        return new Job(node.get("id").asText(), node.get("kind").asText(), node.get("payload"));
    }

    public void complete(String jobId, boolean failed) throws Exception {
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(config.backendUrl() + "/api/worker/jobs/" + jobId + "/complete"))
                .header("x-worker-token", config.workerToken())
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString("{\"failed\":" + failed + "}"))
                .build();
        http.send(request, HttpResponse.BodyHandlers.ofString());
    }
}
