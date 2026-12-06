package com.nitincodes.ereader.focus

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class EReaderFocusModule : Module() {
  private var previousFilter: Int? = null

  private fun getNotificationManager(): NotificationManager? {
    return appContext.reactContext?.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
  }

  private fun restoreDndInternal(): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
      return false
    }
    val nm = getNotificationManager() ?: return false
    val saved = previousFilter ?: return false
    if (!nm.isNotificationPolicyAccessGranted) {
      previousFilter = null
      return false
    }
    return try {
      nm.setInterruptionFilter(saved)
      previousFilter = null
      true
    } catch (_: Throwable) {
      false
    }
  }

  override fun definition() = ModuleDefinition {
    Name("EReaderFocus")

    Function("isSupported") {
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
    }

    Function("hasDndAccess") {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
        return@Function false
      }
      val nm = getNotificationManager() ?: return@Function false
      nm.isNotificationPolicyAccessGranted
    }

    Function("openDndSettings") {
      val context = appContext.reactContext ?: return@Function false
      try {
        val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
          Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS)
        } else {
          Intent(Settings.ACTION_SETTINGS)
        }
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
        true
      } catch (_: Throwable) {
        try {
          val fallback = Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          context.startActivity(fallback)
          true
        } catch (_: Throwable) {
          false
        }
      }
    }

    Function("enableFocusDnd") {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
        return@Function mapOf("supported" to false, "granted" to false, "active" to false)
      }
      val nm = getNotificationManager()
        ?: return@Function mapOf("supported" to true, "granted" to false, "active" to false)

      if (!nm.isNotificationPolicyAccessGranted) {
        return@Function mapOf("supported" to true, "granted" to false, "active" to false)
      }

      return@Function try {
        if (previousFilter == null) {
          previousFilter = nm.currentInterruptionFilter
        }
        // Keep alarms active while silencing calls, banners, vibrations & notification sounds
        nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_ALARMS)
        mapOf("supported" to true, "granted" to true, "active" to true)
      } catch (_: Throwable) {
        mapOf("supported" to true, "granted" to true, "active" to false)
      }
    }

    Function("restoreDnd") {
      restoreDndInternal()
    }

    OnDestroy {
      restoreDndInternal()
    }
  }
}

