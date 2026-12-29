package br.com.tetagov;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import org.json.JSONArray;
import java.util.LinkedHashSet;
import java.util.Set;

final class NotificationEngine {
    static final String CHANNEL = "new_publications";
    static final int JOB_ID = 17001;
    private static final int NOTIFICATION_ID = 17002;
    private static final int MAX_SEEN = 6000;

    private NotificationEngine() {}
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("tetagov_notifications", Context.MODE_PRIVATE); }
    static boolean enabled(Context c) { return prefs(c).getBoolean("enabled", false); }
    static String url(Context c) { return prefs(c).getString("url", ""); }
    static int hours(Context c) { return prefs(c).getInt("hours", 1); }
    static boolean permitted(Context c) {
        if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return false;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null || !nm.areNotificationsEnabled()) return false;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = nm.getNotificationChannel(CHANNEL);
            if (ch != null && ch.getImportance() == NotificationManager.IMPORTANCE_NONE) return false;
        }
        return true;
    }
    static void channel(Context c) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Novos concursos", NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription("Alertas sobre novos registros no feed de concursos.");
            nm.createNotificationChannel(ch);
        }
    }
    static synchronized void configure(Context c, boolean enabled, int hours, String url) {
        hours = Math.max(1, Math.min(24, hours));
        String safe = url == null ? "" : url.trim();
        try { MainActivity.httpsUrl(safe.replace("{date}", "2026-01-01")); }
        catch (Exception e) { safe = ""; }
        SharedPreferences s = prefs(c);
        boolean changed = !safe.equals(s.getString("url", ""));
        if (s.getBoolean("enabled", false) != enabled || s.getInt("hours", 1) != hours || changed) {
            SharedPreferences.Editor ed = s.edit().putBoolean("enabled", enabled).putInt("hours", hours).putString("url", safe);
            if (changed) ed.remove("seen").remove("initialized").remove("lastChecked");
            ed.commit();
            JobScheduler jobs = c.getSystemService(JobScheduler.class);
            if (jobs != null) jobs.cancel(JOB_ID);
        }
        schedule(c);
    }
    static synchronized void schedule(Context c) {
        channel(c);
        JobScheduler js = c.getSystemService(JobScheduler.class);
        if (js == null) return;
        if (!enabled(c) || url(c).isEmpty() || !permitted(c)) { js.cancel(JOB_ID); return; }
        if (js.getPendingJob(JOB_ID) != null) return;
        long interval = Math.max(1, hours(c)) * 60L * 60L * 1000L;
        JobInfo job = new JobInfo.Builder(JOB_ID, new ComponentName(c, NotificationJobService.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true)
                .setPeriodic(interval)
                .build();
        js.schedule(job);
    }
    /** Record IDs, seed the initial snapshot silently and return only genuinely unseen records. */
    static synchronized int observe(Context c, String expectedUrl, Set<String> incoming) {
        if (!expectedUrl.equals(url(c))) return 0;
        SharedPreferences s = prefs(c);
        LinkedHashSet<String> seen = new LinkedHashSet<>();
        try {
            JSONArray previous = new JSONArray(s.getString("seen", "[]"));
            for (int i = 0; i < previous.length(); i++) seen.add(previous.getString(i));
        } catch (Exception ignored) {}
        boolean initialized = s.getBoolean("initialized", false);
        int count = 0;
        for (String id : incoming) {
            if (id == null || id.isEmpty() || id.length() > 2048) continue;
            if (seen.add(id)) count++;
        }
        while (seen.size() > MAX_SEEN) seen.remove(seen.iterator().next());
        JSONArray arr = new JSONArray();
        for (String id : seen) arr.put(id);
        s.edit().putString("seen", arr.toString()).putBoolean("initialized", true)
                .putLong("lastChecked", System.currentTimeMillis()).apply();
        return initialized ? count : 0;
    }
    static void notifyNew(Context c, int count) {
        if (count <= 0 || !enabled(c) || !permitted(c)) return;
        channel(c);
        Intent open = new Intent(c, MainActivity.class);
        open.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        String title = count == 1 ? "1 novo registro de concurso" : count + " novos registros de concursos";
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, CHANNEL) : new Notification.Builder(c);
        b.setSmallIcon(R.drawable.ic_notification).setContentTitle(title)
                .setContentText("Encontrados no feed do TetaGov. Toque para conferir.")
                .setContentIntent(pi).setAutoCancel(true).setOnlyAlertOnce(false)
                .setCategory(Notification.CATEGORY_STATUS).setPriority(Notification.PRIORITY_DEFAULT);
        c.getSystemService(NotificationManager.class).notify(NOTIFICATION_ID, b.build());
    }
    static String status(Context c) {
        if (!enabled(c)) return "Desativadas";
        if (!permitted(c)) return "Permissão não concedida no Android";
        if (url(c).isEmpty()) return "Configure a URL HTTPS do feed";
        JobScheduler js = c.getSystemService(JobScheduler.class);
        return js != null && js.getPendingJob(JOB_ID) != null
                ? "Ativas · verificação aproximada a cada " + hours(c) + "h" : "Agendamento ainda indisponível";
    }
}
