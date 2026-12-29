package br.com.tetagov;

import android.app.job.JobParameters;
import android.app.job.JobService;
import android.os.Handler;
import android.os.Looper;
import org.json.JSONArray;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Set;
import java.util.TimeZone;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;

public final class NotificationJobService extends JobService {
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final AtomicInteger generation = new AtomicInteger();
    private Future<?> running;

    @Override public boolean onStartJob(JobParameters params) {
        if (!NotificationEngine.enabled(this) || !NotificationEngine.permitted(this)) return false;
        String template = NotificationEngine.url(this);
        if (template.isEmpty()) return false;
        final int token = generation.incrementAndGet();
        running = worker.submit(() -> {
            boolean success = false, retry = false;
            Set<String> ids = new LinkedHashSet<>();
            Calendar day = Calendar.getInstance(TimeZone.getTimeZone("America/Sao_Paulo"));
            SimpleDateFormat fmt = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT);
            fmt.setTimeZone(day.getTimeZone());
            int dates = 1; // O coletor publica a data corrente; não notificar histórico por engano.
            for (int i=0; i<dates && generation.get()==token && !Thread.currentThread().isInterrupted(); i++) {
                String date = fmt.format(day.getTime());
                try {
                    JSONObject feed = new JSONObject(MainActivity.request(template.replace("{date}", date)));
                    if (feed.optInt("schemaVersion") != 1 || !date.equals(feed.optString("date"))) throw new IllegalArgumentException("Feed inválido");
                    JSONArray rows = feed.getJSONArray("items");
                    for (int j=0; j<rows.length(); j++) {
                        JSONObject row = rows.optJSONObject(j);
                        if (row != null && date.equals(row.optString("date"))) {
                            String id = row.optString("parentId", row.optString("id", ""));
                            if (!id.isEmpty()) ids.add(id);
                        }
                    }
                    success = true;
                } catch (Exception ex) {
                    // A missing date is common before a scheduled collection; other failures may retry.
                    if (ex.getMessage()==null || !ex.getMessage().contains("HTTP 404")) retry = true;
                }
                day.add(Calendar.DATE, -1);
            }
            if (generation.get()!=token || Thread.currentThread().isInterrupted()) return;
            if (success && NotificationEngine.enabled(this) && template.equals(NotificationEngine.url(this))) {
                int count = NotificationEngine.observe(this, template, ids);
                NotificationEngine.notifyNew(this, count);
            }
            final boolean reschedule = !success && retry;
            new Handler(Looper.getMainLooper()).post(() -> {
                if (generation.get()==token) jobFinished(params, reschedule);
            });
        });
        return true;
    }
    @Override public boolean onStopJob(JobParameters params) {
        generation.incrementAndGet();
        if (running != null) running.cancel(true);
        return NotificationEngine.enabled(this);
    }
    @Override public void onDestroy() {
        generation.incrementAndGet();
        worker.shutdownNow();
        super.onDestroy();
    }
}
