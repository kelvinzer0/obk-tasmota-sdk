package expo.modules.localnotifications

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val CHANNEL_ID = "smart-home"

class NotificationPermissionException :
  CodedException("Notification permission has not been granted")

class LocalNotificationsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("LocalNotifications")

    AsyncFunction("notify") { title: String, body: String ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
        context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
      ) {
        throw NotificationPermissionException()
      }

      val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      ensureChannel(context, manager)

      val notificationId = (System.currentTimeMillis() and 0x7fffffff).toInt()
      val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        Notification.Builder(context, CHANNEL_ID)
      } else {
        @Suppress("DEPRECATION")
        Notification.Builder(context)
      }

      val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)?.apply {
        addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      }
      val contentIntent = launchIntent?.let {
        PendingIntent.getActivity(
          context,
          notificationId,
          it,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
      }

      builder
        .setSmallIcon(android.R.drawable.ic_dialog_info)
        .setContentTitle(title)
        .setContentText(body)
        .setStyle(Notification.BigTextStyle().bigText(body))
        .setAutoCancel(true)
        .setCategory(Notification.CATEGORY_EVENT)
        .setWhen(System.currentTimeMillis())
        .setShowWhen(true)

      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
        @Suppress("DEPRECATION")
        builder.setPriority(Notification.PRIORITY_HIGH)
      }
      if (contentIntent != null) {
        builder.setContentIntent(contentIntent)
      }

      manager.notify(notificationId, builder.build())
    }
  }

  private fun ensureChannel(context: Context, manager: NotificationManager) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    if (manager.getNotificationChannel(CHANNEL_ID) != null) return
    val appName = context.applicationInfo.loadLabel(context.packageManager).toString()
    val channel = NotificationChannel(
      CHANNEL_ID,
      appName,
      NotificationManager.IMPORTANCE_HIGH
    ).apply {
      description = "Automation and timer notifications"
      enableVibration(true)
      vibrationPattern = longArrayOf(0, 250, 250, 250)
      setShowBadge(true)
    }
    manager.createNotificationChannel(channel)
  }
}
