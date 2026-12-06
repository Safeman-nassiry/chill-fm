# Keep kotlinx.serialization models
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.AnnotationsKt
-keepclassmembers class kotlinx.serialization.json.** {
    *** Companion;
}
-keepclasseswithmembers class kotlinx.serialization.json.** {
    kotlinx.serialization.KSerializer serializer(...);
}
-keep,includedescriptorclasses class com.chillfm.radio.model.**$$serializer { *; }
-keepclassmembers class com.chillfm.radio.model.** {
    *** Companion;
}
-keepclasseswithmembers class com.chillfm.radio.model.** {
    kotlinx.serialization.KSerializer serializer(...);
}

# Keep AppWidget receivers, audio service & Media3 session/notification internals
-keep class com.chillfm.radio.widget.** { *; }
-keep class com.chillfm.radio.audio.** { *; }
-keep class androidx.media3.session.** { *; }
-keep class androidx.media3.exoplayer.** { *; }
-keep class androidx.media3.datasource.** { *; }

# OkHttp optional platform classes
-dontwarn okhttp3.**
-dontwarn okio.**
-dontwarn javax.annotation.**
-dontwarn org.conscrypt.**
-dontwarn org.bouncycastle.**
-dontwarn org.openjsse.**
